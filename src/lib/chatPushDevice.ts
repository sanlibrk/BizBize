import Constants from 'expo-constants';
import * as Crypto from 'expo-crypto';
import * as Notifications from 'expo-notifications';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { doc, runTransaction, serverTimestamp, Timestamp } from 'firebase/firestore';
import { isSparkNotes, services } from './firebase';

export const supportsChatPush = Platform.OS === 'ios' && isSparkNotes &&
  Constants.expoConfig?.extra?.bizBizeChatPush === true;
const STORE_KEY = 'bizbize.chat-push.v1';
const LEASE_MS = 7 * 24 * 60 * 60 * 1_000;

type Device = { uid: string; pairId: string; registrationId: string };
type Language = 'tr' | 'en' | 'de';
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
  return p.granted === true && p.ios?.allowsAlert !== false;
}

async function replaceDevice(device: Device, token: string, language: Language, renewOnly: boolean): Promise<State> {
  const { firestore } = services();
  const ref = doc(firestore, 'sparkPushDevices', device.uid);
  return runTransaction(firestore, async tx => {
    stillSignedIn(device.uid);
    const existing = (await tx.get(ref)).data();
    if (renewOnly && (!existing || existing.registration_id !== device.registrationId)) return 'elsewhere';
    const lease = existing?.expiresAt as Timestamp | undefined;
    if (renewOnly && existing?.token === token && existing?.language === language &&
        typeof lease?.toMillis === 'function' && lease.toMillis() > Date.now() + 2 * 24 * 60 * 60 * 1000) return 'enabled';
    const same = existing?.registration_id === device.registrationId && existing?.pair_id === device.pairId;
    tx.set(ref, {
      owner: device.uid, pair_id: device.pairId, registration_id: device.registrationId,
      platform: 'ios', optIn: true, sessionActive: true, token, language,
      optedInAt: same && existing?.optedInAt ? existing.optedInAt : serverTimestamp(),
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
  return replaceDevice(device, token, language, false);
});

export const refreshChatPush = (uid: string, pairId: string, language: Language) => serial(async (): Promise<State> => {
  const local = await localDevice();
  if (!local || local.uid !== uid || !supportsChatPush) return 'off';
  if (local.pairId !== pairId) { await revoke(uid); return 'off'; }
  if (!allowsAlerts(await Notifications.getPermissionsAsync())) { await revoke(uid); return 'system-off'; }
  stillSignedIn(uid);
  const token = await expoToken();
  const state = await replaceDevice(local, token, language, true);
  if (state === 'elsewhere') await SecureStore.deleteItemAsync(STORE_KEY);
  return state;
});

export function installChatPushForegroundHandler() {
  if (!supportsChatPush) return;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldShowBanner: false, shouldShowList: false, shouldPlaySound: false, shouldSetBadge: false }),
  });
}
