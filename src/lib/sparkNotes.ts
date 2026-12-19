import { PHOTO_CAPTION_LIMIT, photoCaptionEnabled } from './photoCaption';
import { CHAT_DELETED_BODY, canDeleteOwnChatMessage, canDeleteOwnChatMessageForEveryone, canEditOwnChatMessage, chatMessageMutationsEnabled } from './chatMessageMutation';
import { personalStickerPhoto } from './personalSticker';
import { chatSticker, stickerLabel } from './chatStickers';
import { MEMORY_PHOTO_PLACEHOLDER, PHOTO_PLACEHOLDER, privatePhotosEnabled, type PrivatePhoto, validPrivatePhoto } from './privatePhoto';
import { MAX_VOICE_SECONDS, MEMORY_VOICE_PLACEHOLDER, validVoiceRecording, VOICE_PLACEHOLDER, voiceNotesEnabled } from './voiceNote';
import { validChatReplyId } from './chatReply';
import { isTaskScope, taskActionPatch, taskActions, taskIsOpen } from '../../firebase/functions/src/task-policy';
import { deliveryEnabled, shouldConfirmDelivery } from './deliveryPolicy';
import { commitChatMessage } from './chatCommit';
import { textAllowed } from '../../firebase/functions/src/content-safety';
import { deleteUser } from 'firebase/auth';
import {
  Bytes, collection, deleteDoc, deleteField, doc, getDocFromServer, getDocsFromServer, limit, onSnapshot,
  orderBy, query, runTransaction, serverTimestamp, setDoc, Timestamp, updateDoc, where, writeBatch,
  type DocumentData,
} from 'firebase/firestore';
import * as Crypto from 'expo-crypto';
import Constants from 'expo-constants';
import { services } from './firebase';
import { presenceAvailable } from './presence';
import { normalizeInviteCode, isValidInviteCode } from './invites';
import { EMPTY_DATA, type SharedData, type LiveLocation, type Message } from '../types';
import type { DailyMemory, DailyMemoryInput } from './dailyMemoryTypes';
import { civilDate } from '../features/daily-memories/calendar';

import { watchPairStartup, type PairStartupObserver } from './watchPairStartup';
import { confirmedMessage } from './sparkChatSnapshot';
import { readSparkReplyWindow } from './sparkReplyWindow';

const db = () => services().firestore;
const pairRef = (pid: string) => doc(db(), 'sparkPairs', pid);
const userRef = (uid: string) => doc(db(), 'sparkUsers', uid);
type Pair = { members: string[]; status: 'pending' | 'active' | 'closed'; expires_at: Timestamp };
const now = () => new Date().toISOString();
const uidOf = () => {
  const user = services().auth.currentUser;
  if (!user) throw new Error('Önce giriş yap.');
  if (!user.emailVerified) throw new Error('Önce e-posta adresini doğrula.');
  return user.uid;
};
async function myPair(uid = uidOf()) {
  const pid = (await getDocFromServer(userRef(uid))).data()?.pair_id;
  if (!pid) return null;
  const ref = pairRef(pid);
  const snap = await getDocFromServer(ref);
  return snap.exists() ? { pid: pid as string, ref, pair: snap.data() as Pair } : null;
}
async function activePair() {
  const state = await myPair();
  if (!state || state.pair.status !== 'active') throw new Error('Önce partnerinle eşleş.');
  return state;
}

const quotaMessage = 'Ücretsiz Firebase kotası doldu. Yeni kayıt gönderilmedi. Bir süre sonra tekrar dene.';
let pausedUntil = 0;
export function friendlySparkError(error: unknown) {
  const code = (error as { code?: string } | null)?.code?.split('/').at(-1);
  if (code === 'resource-exhausted') {
    pausedUntil = Date.now() + 120000;
    return new Error(quotaMessage, { cause: error });
  }
  return error;
}
async function sparkWrite<T>(fn: () => Promise<T>, essential = false): Promise<T> {
  if (!essential && Date.now() < pausedUntil) throw new Error(quotaMessage);
  try { return await fn(); } catch (error) { throw friendlySparkError(error); }
}

function shape(pid: string, pair: DocumentData): SharedData {
  return { ...EMPTY_DATA, members: (pair.members as string[]).map((uid, i) => ({ user_id: uid, couple_id: pid, slot: i + 1 })) };
}
export async function loadSparkShared(uid: string): Promise<SharedData> {
  const room = await myPair(uid);
  if (!room || room.pair.status === 'closed') return { ...EMPTY_DATA };
  const parts = shape(room.pid, room.pair);
  if (room.pair.status === 'pending') return parts;
  const [messages, locations] = await Promise.all([
    getDocsFromServer(query(collection(room.ref, 'messages'), orderBy('created_at', 'desc'), limit(120))),
    getDocsFromServer(collection(room.ref, 'locations')),
  ]);
  return { ...parts, messages: messages.docs.map(confirmedMessage).reverse(),
    locations: locations.docs.map(d => d.data() as LiveLocation) };
}
export async function loadSparkReplyWindow(uid: string, pairId: string, id: string): Promise<Message[]> {
  if (!validChatReplyId(id) || uidOf() !== uid) return [];
  const room = await activePair();
  if (room.pid !== pairId || room.pair.members.length !== 2 || !room.pair.members.includes(uid)) return [];
  const result = await readSparkReplyWindow(collection(room.ref, 'messages'), pairId, id);
  const verified = uidOf() === uid ? await myPair(uid) : null;
  return verified?.pid === pairId && verified.pair.status === 'active' && verified.pair.members.includes(uid) && uidOf() === uid ? result : [];
}
export function watchSparkShared(uid: string, onData: (data: SharedData) => void, onStatus: (status: string) => void, onPairStartup: PairStartupObserver) {
  let sharedStops: (() => void)[] = [], state: SharedData = { ...EMPTY_DATA }, generation = 0;
  let scope: string | undefined;
  const failed = (e: unknown) => {
    const friendly = friendlySparkError(e);
    onStatus(friendly instanceof Error && friendly.message === quotaMessage ? quotaMessage : 'Firebase bağlantısı yok · son veriler');
  };
  const update = (part: Partial<SharedData>) => { state = { ...state, ...part }; onData(state); };
  const resetFeeds = () => { generation++; sharedStops.forEach(stop => stop()); sharedStops = []; };
  const stop = watchPairStartup(db(), uid, true, (result, members) => {
    // One server-confirmed membership snapshot supplies both the route and the
    // shared state. Never wait for a second observer (or private media) to open.
    const next = (result.status === 'paired' || result.status === 'pending') && members
      ? JSON.stringify([result.status, result.pairId, ...members]) : undefined;
    if (scope !== next || !next) {
      resetFeeds();
      scope = next;
      state = { ...EMPTY_DATA };
      if (members && (result.status === 'paired' || result.status === 'pending')) {
        const pairId = result.pairId;
        update({ members: members.map((userId, i) => ({ user_id: userId, couple_id: pairId, slot: i + 1 })) });
      } else onData(state);
      onPairStartup(result);
      if (result.status === 'paired' && members) {
        const next = result.pairId;
        const ref = pairRef(next);
        const version = generation;
        const peer = members.find(member => member !== uid);
        const attempted = new Set<string>();
        sharedStops = [
          onSnapshot(query(collection(ref, 'messages'), orderBy('created_at', 'desc'), limit(120)), { includeMetadataChanges: true }, data => {
            if (version !== generation) return;
            const messages = data.docs.map(confirmedMessage).reverse();
            update({ messages });
            if (!deliveryEnabled || !peer || data.metadata.fromCache || services().auth.currentUser?.uid !== uid) return;
            const current = new Set(messages.filter(m => m.delivery_v === 1 && !m.delivered).map(m => m.id));
            for (const id of attempted) if (!current.has(id)) attempted.delete(id);
            for (const m of messages) {
              if (!shouldConfirmDelivery(m, next, peer, uid) || attempted.has(m.id)) continue;
              attempted.add(m.id);
              // One small update per new message; no extra subscription or push-based inference.
              void sparkWrite(() => updateDoc(doc(ref, 'messages', m.id), { delivered: true })).catch(() => {});
            }
          }, failed),
          onSnapshot(collection(ref, 'locations'), data => {
            if (version === generation) update({ locations: data.docs.map(d => d.data() as LiveLocation) });
          }, failed),
        ];
      }
    } else onPairStartup(result);
    onStatus(result.status === 'unavailable' ? 'Firebase bağlantısı yok · son veriler'
      : result.status === 'checking' ? 'Firebase · bağlantı kontrol ediliyor' : 'Firebase ile eşitlendi');
  });
  return () => { stop(); resetFeeds(); };
}

async function closePair(block = false) {
  const uid = uidOf(), state = await myPair(uid);
  if (!state || state.pair.status === 'closed') return;
  const partner = state.pair.members.find(id => id !== uid);
  if (block && !partner) throw new Error('Önce partnerinle eşleş.');
  const batch = writeBatch(db());
  batch.update(state.ref, { status: 'closed' });
  batch.delete(doc(state.ref, 'locations', uid));
  batch.delete(doc(state.ref, 'consents', uid));
  if (block) batch.set(doc(db(), 'sparkBlocks', uid, 'accounts', partner!), { pair_id: state.pid, created_at: serverTimestamp() });
  await batch.commit();
}

async function eraseAuthored(room: NonNullable<Awaited<ReturnType<typeof myPair>>>, uid: string) {
  for (const name of ['notes', 'messages'] as const) {
    for (;;) {
      const snap = await getDocsFromServer(query(collection(room.ref, name), where('author_id','==',uid), limit(100)));
      if (snap.empty) break;
      const batch = writeBatch(db()); snap.docs.forEach(row => batch.delete(row.ref)); await batch.commit();
      if (snap.size < 100) break;
    }
  }
  const batch = writeBatch(db());
  batch.delete(doc(room.ref, 'locations', uid));
  batch.delete(doc(room.ref, 'consents', uid));
  if (presenceAvailable) {
    batch.delete(doc(room.ref, 'presence', uid));
    batch.delete(doc(room.ref, 'typing', uid));
    batch.delete(doc(room.ref, 'receipts', uid));
  }
  await batch.commit();
}

export async function sparkCall(name: string, args: Record<string, unknown>): Promise<unknown> {
  return sparkWrite(async () => {
    if (name === 'deleteAccount') {
      const account = services().auth.currentUser;
      if (!account) throw new Error('Önce giriş yap.');
      const token = await account.getIdTokenResult();
      if (Date.now() - Date.parse(token.authTime) > 4 * 60 * 1000) throw new Error('Hesabını güvenle silmek için tekrar giriş yap ve hemen yeniden dene.');
      // Unverified accounts cannot create a Spark profile.
      if (account.emailVerified) {
        const profile = userRef(account.uid);
        const hasProfile = (await getDocFromServer(profile)).exists();
        if (hasProfile) {
          await closePair();
          const previous = await myPair(account.uid);
          if (previous) await eraseAuthored(previous, account.uid);
        }
        // Account deletion applies to every device, not just this installation.
        // Close the pair first so another signed-in device cannot renew the registration.
        const cleanup = writeBatch(db());
        cleanup.delete(doc(db(), 'sparkPushDevices', account.uid));
        if (hasProfile) cleanup.delete(profile);
        await cleanup.commit();
      }
      await deleteUser(account);
      return {};
    }
    const uid = uidOf();
    switch (name) {
      case 'createInvite': {
        const previous = await myPair(uid);
        if (previous?.pair.status === 'active') throw new Error('Zaten eşleştin.');
        if (previous?.pair.status === 'closed') await eraseAuthored(previous, uid);
        const bytes = await Crypto.getRandomBytesAsync(6);
        const code = Array.from(bytes, a => a.toString(16).padStart(2, '0')).join('').toUpperCase();
        const expires = Date.now() + 24 * 60 * 60 * 1000 - 15000;
        const batch = writeBatch(db());
        if (previous?.pair.status === 'pending') batch.update(previous.ref, { status: 'closed' });
        batch.set(pairRef(code), { members:[uid], status:'pending', created_at: serverTimestamp(), expires_at: Timestamp.fromMillis(expires) });
        batch.set(userRef(uid), { pair_id: code });
        await batch.commit();
        return { code, expires_at: new Date(expires).toISOString() };
      }
      case 'joinPair': {
        const code = normalizeInviteCode(String(args.code ?? ''));
        if (!isValidInviteCode(code)) throw new Error('Kod geçersiz, kullanılmış veya süresi dolmuş.');
        const previous = await myPair(uid);
        if (previous?.pair.status === 'closed') await eraseAuthored(previous, uid);
        if (previous?.pair.status === 'active') throw new Error('Önce mevcut eşleşmeni veya davetini bitir.');
        try {
          return await runTransaction(db(), async tx => {
            const profile = userRef(uid);
            const priorId = (await tx.get(profile)).data()?.pair_id;
            if (priorId === code) throw new Error('Kendi kodunla eşleşemezsin.');
            const priorRef = typeof priorId === 'string' ? pairRef(priorId) : null;
            const prior = priorRef ? (await tx.get(priorRef)).data() as Pair | undefined : undefined;
            if (prior?.status === 'active') throw new Error('Önce mevcut eşleşmeni veya davetini bitir.');
            const ref = pairRef(code); const invite = (await tx.get(ref)).data() as Pair | undefined;
            if (!invite || invite.status !== 'pending' || invite.expires_at.toMillis() <= Date.now()) throw new Error('Kod geçersiz, kullanılmış veya süresi dolmuş.');
            if (invite.members.includes(uid)) throw new Error('Kendi kodunla eşleşemezsin.');
            // Retire our pending invitation only in the same successful join transaction.
            if (priorRef && prior?.status === 'pending') tx.update(priorRef, { status: 'closed' });
            tx.update(ref, { status:'active', members:[invite.members[0],uid] }); tx.set(profile, { pair_id:code });
            return { couple_id: code };
          });
        } catch (error) {
          if ((error as { code?: string }).code === 'permission-denied') throw new Error('Kod geçersiz, kullanılmış veya süresi dolmuş.');
          throw error;
        }
      }
      case 'disconnectPair': return closePair();
      case 'blockPartner': return closePair(true);
      case 'setLocationSharing': {
        const room = await myPair(uid), enabled = args.enabled === true;
        const version = Crypto.randomUUID();
        if (!room || room.pair.status !== 'active') {
          if (!enabled) return { version };
          throw new Error('Önce partnerinle eşleş.');
        }
        const batch = writeBatch(db());
        batch.set(doc(room.ref,'consents',uid), { enabled, version });
        if (!enabled) batch.delete(doc(room.ref, 'locations', uid));
        await batch.commit();
        return { version };
      }
      case 'publishLocation': {
        const room = await activePair();
        if (args.couple_id !== room.pid) throw new Error('Eşleşme sona erdi.');
        await setDoc(doc(room.ref, 'locations', uid), { user_id:uid, couple_id:room.pid,
          latitude:args.latitude, longitude:args.longitude, accuracy:args.accuracy ?? null, captured_at:args.captured_at,
          updated_at:now(), sharing:true, version:args.version }); return {};
      }
      case 'sendMessage': {
        const sticker = chatSticker(args.sticker_id);
        if (args.sticker_id !== undefined && (!sticker || args.kind !== 'text' || args.task_scope !== undefined
          || args.photo !== undefined || args.voiceBytes !== undefined || args.body !== stickerLabel(sticker, 'tr')))
          throw new Error('Sticker gönderilemedi.');
        const voice = args.voiceBytes;
        const duration = args.voiceSeconds;
        const photo = args.photo as PrivatePhoto | undefined;
        const photoSticker = args.photo_sticker;
        if (photoSticker !== undefined && (photoSticker !== true || !photo || !personalStickerPhoto(photo)
          || sticker || args.task_scope !== undefined || voice !== undefined || duration !== undefined))
          throw new Error('Kişisel sticker geçersiz.');
        if (photo !== undefined && (!privatePhotosEnabled || !photo || voice !== undefined
          || args.kind !== 'text' || !validPrivatePhoto(photo) || (args.body !== PHOTO_PLACEHOLDER
            && (!photoCaptionEnabled || typeof args.body !== 'string' || args.body.length > PHOTO_CAPTION_LIMIT))))
          throw new Error('Fotoğraf hazırlanamadı.');
        if (voice !== undefined && (!voiceNotesEnabled || args.kind !== 'text' || args.body !== VOICE_PLACEHOLDER
          || !(voice instanceof Uint8Array) || typeof duration !== 'number' || duration > MAX_VOICE_SECONDS
          || !validVoiceRecording(voice, duration))) throw new Error('Ses kaydı geçersiz.');
        if (typeof args.body !== 'string' || !textAllowed(args.body)) throw new Error('Bu metin içerik kurallarına uygun değil.');
        const room = await activePair();
        if (room.pid !== args.expectedPairId || services().auth.currentUser?.uid !== uid) throw new Error('Eşleşme sona erdi.');
        const scope = args.task_scope;
        if (scope !== undefined && (args.kind !== 'task' || !isTaskScope(scope))) throw new Error('Görev türü geçersiz.');
        const replyTo = args.reply_to;
        if (replyTo !== undefined && (args.kind !== 'text' || !validChatReplyId(replyTo) || replyTo === args.id))
          throw new Error('Yanıtlanan mesaj artık kullanılamıyor.');
        const messageRef = doc(room.ref, 'messages', String(args.id));
        const message = { id:args.id, author_id:uid, couple_id:room.pid,
          kind:args.kind, body:args.body, completed_at:null, memory_id:null, created_at:now(),
          ...(deliveryEnabled && args.kind === 'text' ? { delivery_v: 1 } : {}),
          ...(chatMessageMutationsEnabled && args.kind === 'text' ? {server_created_at:serverTimestamp()} : {}),
          ...(isTaskScope(scope) ? { task_scope: scope } : {}),
          ...(replyTo ? { reply_to: replyTo } : {}),
          ...(sticker ? { sticker_id: sticker.id } : {}),
          ...(photoSticker === true ? { photo_sticker: true } : {}),
          ...(photo ? photoFields(photo) : {}),
          ...(voice instanceof Uint8Array ? { voice_bytes: Bytes.fromUint8Array(voice), voice_seconds: duration } : {}),
        };
        const recipient = room.pair.members.find(other => other !== uid);
        const projectId = process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID;
        const queue = args.kind !== 'text' || Constants.expoConfig?.extra?.bizBizeChatPush !== true ? null
          : process.env.EXPO_PUBLIC_FIREBASE_RELEASE_PUSH_QUEUE === '1' && projectId === 'biz-bize-65c02' ? 'pushReleaseQueue'
          : process.env.EXPO_PUBLIC_FIREBASE_PILOT_QUEUE === '1'
            && /^biz-bize-push-pilot-[a-z0-9]{4,10}$/.test(projectId ?? '') ? 'pushPilotQueue' : null;
        await commitChatMessage(() => setDoc(messageRef, message), queue && recipient ? () => {
          const batch = writeBatch(db());
          batch.set(messageRef, {...message, push_queued_at:serverTimestamp()});
          batch.set(doc(db(), queue, String(args.id)), {
            pair_id:room.pid, sender:uid, recipient, queued_at:serverTimestamp(),
          });
          return batch.commit();
        } : undefined, () => services().auth.currentUser?.uid === uid);
        return {};
      }
      case 'editChatMessage':
      case 'deleteChatMessage': {
        if (!chatMessageMutationsEnabled) throw new Error('Mesaj güncellenemedi.');
        const room = await activePair();
        if (room.pid !== args.expectedPairId || room.pair.members.length !== 2 || services().auth.currentUser?.uid !== uid)
          throw new Error('Eşleşme sona erdi.');
        if (typeof args.id !== 'string' || !validChatReplyId(args.id)) throw new Error('Kayıt bulunamadı.');
        const target = doc(room.ref, 'messages', args.id);
        const editing = name === 'editChatMessage';
        const body = editing && typeof args.body === 'string' ? args.body.trim() : '';
        if (editing && (!body || body.length>2000 || !textAllowed(body)))
          throw new Error('Bu metin içerik kurallarına uygun değil.');
        await runTransaction(db(), async tx => {
          const current = (await tx.get(target)).data();
          if (services().auth.currentUser?.uid !== uid || !current || current.couple_id !== room.pid
            || current.id !== target.id || !canDeleteOwnChatMessage(current,uid))
            throw new Error(editing ? 'Mesaj güncellenemedi.' : 'Mesaj silinemedi.');
          if (editing) {
            // The local check is just immediate feedback. Firestore request.time is authoritative.
            if (!canEditOwnChatMessage(current,uid)) throw new Error('Mesaj düzenleme süresi doldu.');
            if (body !== current.body) tx.update(target,{ body, edited_at:serverTimestamp() });
            return;
          }
          if (!canDeleteOwnChatMessageForEveryone(current,uid)) throw new Error('Herkesten silme süresi doldu.');
          tx.set(target,{ id:current.id, couple_id:current.couple_id, author_id:current.author_id, kind:'text',
            body:CHAT_DELETED_BODY, created_at:current.created_at, completed_at:null, memory_id:null,
            ...(current.server_created_at ? {server_created_at:current.server_created_at} : {}), deleted_at:serverTimestamp() });
        });
        return {};
      }
      case 'completeTask': {
        const room = await activePair();
        const action = args.action ?? 'complete';
        if (action !== 'complete' && action !== 'decline' && action !== 'withdraw') throw new Error('Görev işlemi geçersiz.');
        if ((args.expectedPairId !== undefined && room.pid !== args.expectedPairId)
          || services().auth.currentUser?.uid !== uid) throw new Error('Eşleşme sona erdi.');
        const task = doc(room.ref, 'messages', String(args.id));
        await runTransaction(db(), async tx => {
          const current = (await tx.get(task)).data();
          if (!current || !taskActions(current, uid).includes(action)) throw new Error('Bu görev için bu işlemi yapamazsın.');
          tx.update(task, taskActionPatch(current, uid, action, now()));
        });
        return {};
      }
      case 'convertTaskToMemory': {
        const room = await activePair();
        if (room.pid !== args.expectedPairId || services().auth.currentUser?.uid !== uid) throw new Error('Eşleşme sona erdi.');
        if (typeof args.id !== 'string' || !/^[a-zA-Z0-9_-]{1,100}$/.test(args.id)) throw new Error('Kayıt bulunamadı.');
        const id = args.id, memoryId = 'task-' + id;
        const task = doc(room.ref, 'messages', id), note = doc(room.ref, 'notes', memoryId);
        return runTransaction(db(), async tx => {
          const source = (await tx.get(task)).data();
          if (!source || source.kind !== 'task' || !source.completed_at || source.task_resolution) throw new Error('Yalnız tamamlanan görevler anıya dönüştürülebilir.');
          if (source.memory_id) return { created: false };
          if (!textAllowed(source.body)) throw new Error('Bu metin içerik kurallarına uygun değil.');
          const stamped = now();
          tx.update(task, { memory_id: memoryId });
          tx.set(note, { id:memoryId, source_task_id:id, author_id:uid, body:source.body,
            day:civilDate(new Date(source.completed_at)), created_at:stamped, updated_at:stamped });
          return { created: true };
        });
      }
      case 'reportContent': {
        const room = await activePair();
        const kind = args.kind === 'message' || args.kind === 'memory' ? args.kind : 'account';
        const content_id = kind === 'account' ? '' : String(args.content_id ?? '');
        let reported_content = '';
        let reported_media: Record<string,unknown> | undefined;
        if (kind !== 'account') {
          if (!content_id || content_id.includes('/')) throw new Error('Kayıt bulunamadı.');
          const record = await getDocFromServer(doc(room.ref, kind === 'message' ? 'messages' : 'notes', content_id));
          if (!record.exists()) throw new Error('Kayıt bulunamadı.');
          const item = record.data();
          reported_content = item.body;
          if (args.includeMedia === true && item.author_id !== uid && (item.photo_bytes || item.voice_bytes)) {
            reported_media = { photo_bytes:item.photo_bytes ?? null, photo_width:item.photo_width ?? null,
              photo_height:item.photo_height ?? null, voice_bytes:item.voice_bytes ?? null, voice_seconds:item.voice_seconds ?? null };
          }
        }
        await setDoc(doc(db(),'sparkReports',String(args.id)), { reporter_id:uid, pair_id:room.pid, kind,
          content_id, reason:String(args.reason ?? ''), details:String(args.details ?? ''), reported_content, ...(reported_media ? { reported_media } : {}), created_at:serverTimestamp() });
        return {};
      }
      default: throw new Error('Bu özellik fotoğrafsız ücretsiz sürümde kullanılamaz.');
    }
  }, ['setLocationSharing','disconnectPair','blockPartner','deleteAccount'].includes(name) && args.enabled !== true);
}

export function watchDailyMemories(pid: string, update: (data: DailyMemory[]) => void, failure: (e: unknown) => void) {
  return onSnapshot(query(collection(pairRef(pid), 'notes'), orderBy('day','desc'), limit(200)),
    snap => update(snap.docs.map(row => row.data() as DailyMemory)), e => failure(friendlySparkError(e)));
}
function photoFields(photo: PrivatePhoto) {
  return { photo_bytes: Bytes.fromUint8Array(photo.bytes), photo_width: photo.width, photo_height: photo.height };
}
function memoryPhoto(input: DailyMemoryInput, room: Awaited<ReturnType<typeof activePair>>) {
  const photo = input.photoEdit;
  if (photo === undefined) return {};
  if (!privatePhotosEnabled || input.expectedPairId !== room.pid) throw new Error('Fotoğraf kaydedilemedi.');
  if (photo === null) return { photo_bytes:deleteField(), photo_width:deleteField(), photo_height:deleteField() };
  if (!validPrivatePhoto(photo)) throw new Error('Fotoğraf hazırlanamadı.');
  return photoFields(photo);
}
function memoryVoice(input: DailyMemoryInput, room: Awaited<ReturnType<typeof activePair>>, uid: string) {
  if ((input.expectedPairId !== undefined && input.expectedPairId !== room.pid) || services().auth.currentUser?.uid !== uid)
    throw new Error('Eşleşme sona erdi.');
  const voice = input.voiceEdit;
  if (voice === undefined) return {};
  if (!voiceNotesEnabled || input.expectedPairId !== room.pid) throw new Error('Ses kaydı geçersiz.');
  if (voice === null) return { voice_bytes: deleteField(), voice_seconds: deleteField() };
  if (!validVoiceRecording(voice.bytes, voice.seconds)) throw new Error('Ses kaydı geçersiz.');
  return { voice_bytes: Bytes.fromUint8Array(voice.bytes), voice_seconds: voice.seconds };
}
export const addDailyMemory = (input: DailyMemoryInput) => sparkWrite(async () => {
  const uid = uidOf(), room = await activePair();
  const body = input.body.trim() || (input.voiceEdit ? MEMORY_VOICE_PLACEHOLDER : input.photoEdit ? MEMORY_PHOTO_PLACEHOLDER : '');
  if (!textAllowed(body) || input.voiceEdit === null || input.photoEdit === null) throw new Error('Bu metin içerik kurallarına uygun değil.');
  const audio = memoryVoice(input, room, uid);
  const id = Crypto.randomUUID(), stamped = now();
  await setDoc(doc(room.ref, 'notes', id), { ...audio, ...memoryPhoto(input, room), day:input.day, body, id, author_id:uid, created_at:stamped, updated_at:stamped });
});
export const updateDailyMemory = (id: string, input: DailyMemoryInput) => sparkWrite(async () => {
  const uid = uidOf(), room = await activePair();
  if (!textAllowed(input.body)) throw new Error('Bu metin içerik kurallarına uygun değil.');
  const audio = memoryVoice(input, room, uid);
  await updateDoc(doc(room.ref, 'notes', id), { day:input.day, body:input.body.trim(), updated_at:now(), ...audio, ...memoryPhoto(input, room) });
});
export const deleteDailyMemory = (id: string) => sparkWrite(async () => {
  const room = await activePair();
  await deleteDoc(doc(room.ref, 'notes', id));
});

/** Keep unresolved tasks visible independently of the bounded chat history. */
export function watchSparkOpenTasks(pid: string, receive: (tasks: Message[]) => void, fail: (error: unknown) => void) {
  const active = query(collection(pairRef(pid), 'messages'), where('kind', '==', 'task'), where('completed_at', '==', null));
  return onSnapshot(active, { includeMetadataChanges: true }, snapshot => {
    if (!snapshot.metadata.fromCache) receive(snapshot.docs.map(item => item.data() as Message).filter(taskIsOpen));
  }, fail);
}
