import Constants from 'expo-constants';
import * as Crypto from 'expo-crypto';
import * as Notifications from 'expo-notifications';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { deleteField, doc, runTransaction, serverTimestamp, Timestamp } from 'firebase/firestore';
import { isSparkNotes, services } from './firebase';
import { pushLanguage, type Language, type PushLanguage } from '../i18n/languages';

import { hasPushToneSettings, localChatPushTone, storeChatPushTone, type ChatPushTone } from './notificationTones';

import { devicePushContentPreview, pushContentPreviewAvailable, storeDevicePushContentPreview } from './chatPushPreviewPreference';

import { canReceiveChatNotifications, chatPushPresentation } from './chatPushPresentation';

export const supportsChatPush = Platform.OS === 'ios' && isSparkNotes &&
  Constants.expoConfig?.extra?.bizBizeChatPush === true;
const STORE_KEY = 'bizbize.chat-push.v1';
const LEASE_MS = 7 * 24 * 60 * 60 * 1_000;

type Device = { uid: string; pairId: string; registrationId: string };
type State = 'enabled' | 'off' | 'system-off' | 'elsewhere';
const error = (code: string) => new Error(code);

async function localDevice(): Promise<Device | null> {
  if (!supportsChatPush) return null;
  const value = await SecureStore.getItemAsync(STORE_KEY);
  if (!value) return null;
  const draft = JSON.parse(value) as Partial<Device>;
  return typeof draft.uid === 'string' && typeof draft.pairId === 'string' && typeof draft.registrationId === 'string'
    ? draft as Device
    : null;
}

function stillSignedIn(uid: string) {
  const user = services().auth.currentUser;
  if (!user?.emailVerified || user.uid !== uid) throw error('push-session-ended');
}

function allowsAlerts(p: Awaited<ReturnType<typeof Notifications.getPermissionsAsync>>) {
  return canReceiveChatNotifications(p);
}

async function replaceDevice(device: Device, token: string, language: PushLanguage, renewOnly: boolean): Promise<State> {
  const { firestore } = services();
  const sound = hasPushToneSettings ? await localChatPushTone() : undefined;
  const preference = sound === 'silent' ? undefined : sound;
  const preview = pushContentPreviewAvailable && await devicePushContentPreview(device.uid);
  const ref = doc(firestore, 'sparkPushDevices', device.uid);
  return runTransaction(firestore, async tx => {
    stillSignedIn(device.uid);
    const existing = (await tx.get(ref)).data();
    if (renewOnly && (!existing || existing.registration_id !== device.registrationId)) return 'elsewhere';
    const lease = existing?.expiresAt as Timestamp | undefined;
    if (renewOnly && existing?.token === token && existing?.language === language &&
        existing?.soundPreference === preference &&
        (existing?.contentPreviewAt != null) === preview &&
        typeof lease?.toMillis === 'function' && lease.toMillis() > Date.now() + 2 * 24 * 60 * 60 * 1000) return 'enabled';
    const same = existing?.registration_id === device.registrationId && existing?.pair_id === device.pairId;
    tx.set(ref, {
      owner: device.uid, pair_id: device.pairId, registration_id: device.registrationId,
      platform: 'ios', optIn: true, sessionActive: true, token, language,
      optedInAt: same && existing?.optedInAt ? existing.optedInAt : serverTimestamp(),
      ...(preference ? { soundPreference:preference } : {}),
      ...(preview ? {contentPreviewAt:same && existing?.contentPreviewAt ? existing.contentPreviewAt : serverTimestamp()} : {}),
      expiresAt: Timestamp.fromMillis(Date.now() + LEASE_MS - 60_000),
    });
    return 'enabled';
  });
}

async function expoToken() {
  const projectId = Constants.easConfig?.projectId ?? Constants.expoConfig?.extra?.eas?.projectId;
  if (typeof projectId !== 'string' || !projectId) throw error('push-config');
  return (await Notifications.getExpoPushTokenAsync({ projectId })).data;
}

let sequence: Promise<unknown> = Promise.resolve();
function serial<T>(fn: () => Promise<T>): Promise<T> {
  const next = sequence.then(fn);
  sequence = next.catch(() => {});
  return next;
}

// Update only the registration owned by this installation; do not request permissions or replace another device.
export const changeChatPushTone = (uid:string, pairId:string, tone:ChatPushTone) => serial(async () => {
  if (!supportsChatPush || !hasPushToneSettings) return 'off';
  stillSignedIn(uid);
  await storeChatPushTone(tone);
  const local = await localDevice();
  if (!local || local.uid !== uid || local.pairId !== pairId) return 'off';
  const { firestore } = services();
  const ref = doc(firestore,'sparkPushDevices',uid);
  const result = await runTransaction(firestore, async tx => {
    const existing = (await tx.get(ref)).data();
    stillSignedIn(uid);
    if (!existing || existing.registration_id !== local.registrationId || existing.pair_id !== pairId ||
        existing.optIn !== true || existing.sessionActive !== true) return 'off';
    const expiresAt=existing.expiresAt?.toMillis?.();
    if (typeof expiresAt !== 'number' || expiresAt <= Date.now()) return 'off';
    if (existing.soundPreference !== (tone === 'silent' ? undefined : tone))
      tx.update(ref,{ soundPreference:tone === 'silent' ? deleteField() : tone });
    return 'saved';
  });
  if (result === 'saved' && tone !== 'silent') {
    const status = await Notifications.getPermissionsAsync();
    if (!allowsAlerts(status) || status.ios?.allowsSound === false) return 'system-off';
  }
  return result;
});

// This controls what the remote provider receives, not the iOS display settings.
export const changeDevicePushContentPreview = (uid:string,pairId:string,on:boolean) => serial(async()=>{
  if(!supportsChatPush||!pushContentPreviewAvailable)return 'off';
  stillSignedIn(uid);
  await storeDevicePushContentPreview(uid,on);
  const install=await localDevice();
  if(install?.uid!==uid||install?.pairId!==pairId)return 'off';
  const {firestore}=services();
  const ref=doc(firestore,'sparkPushDevices',uid);
  return runTransaction(firestore,async tx=>{
    const existing=(await tx.get(ref)).data();
    stillSignedIn(uid);
    if(!existing||existing.registration_id!==install.registrationId||existing.owner!==uid||existing.pair_id!==pairId
      ||existing.optIn!==true||existing.sessionActive!==true)return 'off';
    const active=existing.expiresAt?.toMillis?.()>Date.now();
    if(!active)return 'off';
    if((existing.contentPreviewAt!=null)!==on)
      tx.update(ref,{contentPreviewAt:on ? serverTimestamp() : deleteField()});
    return 'saved';
  });
});

async function revoke(uid: string) {
  const local = await localDevice();
  if (!local || local.uid !== uid) return;
  // Do not disable a replacement phone. Only the locally owned registration is revoked.
  const ref = doc(services().firestore, 'sparkPushDevices', uid);
  await runTransaction(services().firestore, async tx => {
    stillSignedIn(uid);
    if ((await tx.get(ref)).data()?.registration_id === local.registrationId) tx.delete(ref);
  });
  await SecureStore.deleteItemAsync(STORE_KEY);
}

export const disableChatPush = (uid: string) => serial(() => revoke(uid));

export const enableChatPush = (uid: string, pairId: string, language: Language) => serial(async (): Promise<State> => {
  if (!supportsChatPush) return 'off';
  stillSignedIn(uid);
  let permission = await Notifications.getPermissionsAsync();
  if (!allowsAlerts(permission) && permission.canAskAgain) {
    permission = await Notifications.requestPermissionsAsync({ ios: { allowAlert: true, allowSound: true, allowBadge: false } });
  }
  if (!allowsAlerts(permission)) { await revoke(uid); return 'system-off'; }
  const token = await expoToken();
  stillSignedIn(uid);
  const old = await localDevice();
  const device = old?.uid === uid && old.pairId === pairId
    ? old
    : { uid, pairId, registrationId: Crypto.randomUUID() };
  // Persist the installation key before remote opt-in so a failed local write cannot orphan an active device.
  await SecureStore.setItemAsync(STORE_KEY, JSON.stringify(device));
  return replaceDevice(device, token, pushLanguage(language), false);
});

export const refreshChatPush = (uid: string, pairId: string, language: Language) => serial(async (): Promise<State> => {
  const local = await localDevice();
  if (!local || local.uid !== uid || !supportsChatPush) return 'off';
  if (local.pairId !== pairId) { await revoke(uid); return 'off'; }
  if (!allowsAlerts(await Notifications.getPermissionsAsync())) { await revoke(uid); return 'system-off'; }
  stillSignedIn(uid);
  const token = await expoToken();
  const state = await replaceDevice(local, token, pushLanguage(language), true);
  if (state === 'elsewhere') await SecureStore.deleteItemAsync(STORE_KEY);
  return state;
});

export function installChatPushForegroundHandler(hasLivePair:()=>boolean) {
  if (!supportsChatPush) return;
  Notifications.setNotificationHandler({
    handleNotification: async notification => chatPushPresentation(notification.request, hasLivePair()),
  });
}
