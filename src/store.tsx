import { createChatDraft } from './lib/chatDraft';
import { PairProfileProvider } from './components/PairProfileProvider';
import { chatSticker, stickerLabel } from './lib/chatStickers';
import type { PairInvite } from './lib/invites';
import { validChatReplyId } from './lib/chatReply';
import React, { createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';
import { onIdTokenChanged } from 'firebase/auth';
import { firebase, isSparkNotes, services } from './lib/firebase';
import { addDailyMemory, deleteDailyMemory, updateDailyMemory, watchDailyMemories } from './lib/sparkNotes';
import { errorSource } from './i18n/translate';
import type { DailyMemory, DailyMemoryActions } from './lib/dailyMemoryTypes';
import { signOutAccount } from './lib/auth';
import { disableChatPush } from './lib/chatPushDevice';
import { loadShared, call, saveMemory, watchShared, clearPhotoCache } from './lib/api';
import { haltLocalTracking, resumeSharing, stopSharing } from './lib/location';
import { makeDemo, DEMO_USER, DEMO_COUPLE } from './demo';
import { watchPairStartup } from './lib/watchPairStartup';
import { startupRoute, type PairStartup, type StartupRoute } from './lib/pairStartup';
import { EMPTY_DATA, type MemoryDraft, type SharedData } from './types';
import { taskActionPatch, taskActions, type TaskAction, type TaskScope } from '../firebase/functions/src/task-policy';

const DEMO_KEY = 'yanyana.preview.v1';
type Session = { user: { id: string; email: string | null; emailVerified: boolean } };
type Store = Partial<DailyMemoryActions> & {
  chatDraft: ReturnType<typeof createChatDraft>; draftScope?: string;
  ready: boolean; session: Session | null; preview: boolean; data: SharedData; userId: string;
  startup: StartupRoute; pairCheckUnavailable: boolean; pairCheckAttempt: number; retryPairStartup: () => void;
  coupleId?: string; pendingInvite?: PairInvite; sync: string; error: string; setError: (s: string) => void;
  openPreview: (empty?: boolean) => Promise<void>; exit: () => Promise<void>;
  refresh: () => Promise<void>; send: (body: string, scope: TaskScope | null, replyTo?: string, stickerId?: string) => Promise<void>;
  convertTaskToMemory?: (id: string) => Promise<{ created: boolean }>;
  actOnTask: (id: string, action: TaskAction) => Promise<void>; addMemory: (draft: MemoryDraft, taskId?: string) => Promise<void>;
  removeMemory: (id: string) => Promise<void>; disconnect: () => Promise<void>; deleteAccount: () => Promise<void>;
};
const Context = createContext<Store | null>(null);
export function Provider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(!firebase);
  const [session, setSession] = useState<Session | null>(null);
  const [preview, setPreview] = useState(false);
  const [pairCheckAttempt, setPairCheckAttempt] = useState(0);
  const [pairCheck, setPairCheck] = useState<{ uid: string; attempt: number; result: PairStartup }>();
  const [data, setData] = useState<SharedData>(EMPTY_DATA);
  const [memorySnapshot, setMemorySnapshot] = useState<{ scope: string; list: DailyMemory[] }>();
  const [sync, setSync] = useState('Bağlanıyor');
  const [error, setError] = useState('');
  const epoch = useRef(0);
  const busyRefresh = useRef(false);
  const queuedRefresh = useRef(false);
  const previousCouple = useRef<string | undefined>(undefined);
  const currentUser = useRef<string | undefined>(undefined);
  const userId = preview ? DEMO_USER : session?.user.id ?? '';
  const coupleId = data.members.find(m => m.user_id === userId)?.couple_id;
  const [chatDraft]=useState(createChatDraft);
  const draftScope=!preview && userId && coupleId && data.members.length===2 ? JSON.stringify([userId,coupleId]) : undefined;
  useLayoutEffect(()=>{ chatDraft.setScope(draftScope); },[chatDraft,draftScope]);
  useEffect(() => {
    if (!firebase) return;
    return onIdTokenChanged(firebase.auth, user => {
      if (user?.uid !== currentUser.current) { chatDraft.setScope(undefined); epoch.current++; clearPhotoCache(); setData(EMPTY_DATA); setMemorySnapshot(undefined); setPairCheck(undefined); }
      currentUser.current = user?.uid;
      if (!user?.emailVerified) setPairCheck(undefined);
      setSession(old => {
        if (!user) return null;
        if (old?.user.id === user.uid && old.user.email === user.email && old.user.emailVerified === user.emailVerified) return old;
        return { user: { id: user.uid, email: user.email, emailVerified: user.emailVerified } };
      });
      setReady(true);
    }, () => { setError('Firebase oturumu yüklenemedi.'); setReady(true); });
  }, [chatDraft]);
  const refresh = useCallback(async () => {
    if (preview || !session?.user.emailVerified) return;
    if (busyRefresh.current) { queuedRefresh.current = true; return; }
    busyRefresh.current = true;
    const requestEpoch = epoch.current;
    try {
      do {
        queuedRefresh.current = false;
        try {
          const next = await loadShared(session.user.id);
          if (requestEpoch === epoch.current) { setData(next); setSync('Eşitlendi'); }
        } catch { if (requestEpoch === epoch.current) setSync('Bağlantı yok · son veriler'); }
      } while (queuedRefresh.current && requestEpoch === epoch.current);
    } finally { busyRefresh.current = false; }
  }, [preview, session]);
  const verifiedUid = !preview && session?.user.emailVerified ? session.user.id : undefined;
  const sharedAttempt = isSparkNotes ? pairCheckAttempt : 0;
  useEffect(() => {
    if (!verifiedUid) return;
    return watchShared(verifiedUid,
      next => { if (currentUser.current === verifiedUid) setData(next); },
      status => { if (currentUser.current === verifiedUid) setSync(status); },
      result => {
        if (currentUser.current === verifiedUid) setPairCheck({ uid: verifiedUid, attempt: sharedAttempt, result });
      });
  }, [verifiedUid, sharedAttempt]);
  useEffect(() => {
    if (isSparkNotes || !verifiedUid) return;
    return watchPairStartup(services().firestore, verifiedUid, false,
      result => setPairCheck({ uid: verifiedUid, attempt: pairCheckAttempt, result }));
  }, [verifiedUid, pairCheckAttempt]);
  const pair: PairStartup = pairCheck && pairCheck.uid === verifiedUid && pairCheck.attempt === pairCheckAttempt
    ? pairCheck.result : { status: 'checking' };
  const startup = startupRoute({ ready, preview, verified: session?.user.emailVerified, pair,
    loadedPair: coupleId, loadedMemberCount: data.members.length });
  const retryPairStartup = () => {
    setPairCheckAttempt(value => value + 1);
    void refresh();
  };
  const memoryScope = isSparkNotes && !preview && session?.user.emailVerified && coupleId && data.members.length === 2
    ? JSON.stringify([session.user.id, coupleId])
    : undefined;
  const dailyMemories = memoryScope && memorySnapshot?.scope === memoryScope ? memorySnapshot.list : [];
  useEffect(() => {
    if (!memoryScope || !coupleId) return;
    let current = true;
    const stop = watchDailyMemories(coupleId, list => {
      if (current) setMemorySnapshot({ scope: memoryScope, list });
    }, err => { if (current) setError(errorSource(err)); });
    return () => { current = false; stop(); };
  }, [memoryScope, coupleId]);
  useEffect(() => {
    if (preview || !session || !coupleId) return;
    void resumeSharing({ userId: session.user.id, coupleId }, () => void refresh()).catch(() => setError('Konum yeniden başlatılamadı. Paylaşım ayarını kontrol et.'));
  }, [preview, session, coupleId, refresh]);
  useEffect(() => {
    if (previousCouple.current && !coupleId && !preview) void haltLocalTracking().catch(() => setError('Cihaz konum servisi durdurulamadı. Konum iznini cihaz ayarlarından kapatabilirsin.'));
    previousCouple.current = coupleId;
  }, [coupleId, preview]);
  // Never cache real messages, photo URLs or coordinates in the preview store.
  useEffect(() => { if (preview) void AsyncStorage.setItem(DEMO_KEY, JSON.stringify(data)).catch(() => setError('Yerel önizleme deposu doldu. Son değişiklikler bu oturumda duruyor; yeniden açılışta kaybolabilir.')); }, [data, preview]);
  const openPreview = async (empty = false) => {
    epoch.current++;
    const saved = empty ? null : await AsyncStorage.getItem(DEMO_KEY);
    let initial = makeDemo(empty);
    if (saved) { try { initial = JSON.parse(saved); } catch {} }
    setData(initial); setPreview(true); setSync('Yerel önizleme'); setError('');
  };
  const exit = async () => {
    if (!preview) {
      if (session?.user.emailVerified) {
        await disableChatPush(session.user.id).catch(() => { throw new Error('Bağlantı yok · son veriler'); });
        await stopSharing();
      }
      else await haltLocalTracking();
      await signOutAccount(); chatDraft.setScope(undefined); clearPhotoCache();
    }
    epoch.current++; setPreview(false); setData(EMPTY_DATA); setError('');
  };
  const send = async (body: string, scope: TaskScope | null, replyTo?: string, stickerId?: string) => {
    const sticker = chatSticker(stickerId);
    if (stickerId !== undefined && (!sticker || scope || (!preview && !isSparkNotes) || data.members.length !== 2))
      throw new Error('Sticker gönderilemedi.');
    const text = sticker ? stickerLabel(sticker, 'tr') : body.trim();
    const stickerField = sticker ? { sticker_id: sticker.id } : {};
    if (!text || text.length > 2000 || !coupleId) throw new Error('1–2000 karakterlik bir mesaj yaz.');
    if (replyTo !== undefined && (!validChatReplyId(replyTo) || scope || (!preview && !isSparkNotes)
      || !data.messages.some(message => message.id === replyTo && message.couple_id === coupleId))) {
      throw new Error('Yanıtlanan mesaj artık kullanılamıyor.');
    }
    const reply = replyTo ? { reply_to: replyTo } : {};
    if (preview) setData(d => ({ ...d, messages: [...d.messages, { id: Crypto.randomUUID(), couple_id: DEMO_COUPLE,
      author_id: DEMO_USER, ...reply, ...stickerField, kind: scope ? 'task' : 'text', ...(scope ? { task_scope: scope } : {}), body: text, completed_at: null, memory_id: null, created_at: new Date().toISOString() }] }));
    else {
      await call('sendMessage', { id: Crypto.randomUUID(), ...reply, ...stickerField, kind: scope ? 'task' : 'text', ...(scope ? { task_scope: scope } : {}), body: text, ...(isSparkNotes ? { expectedPairId: coupleId } : {}) });
      await refresh();
    }
  };
  const actOnTask = useCallback(async (id: string, action: TaskAction) => {
    if (preview) {
      setData(d => ({ ...d, messages: d.messages.map(m => m.id === id && taskActions(m, userId).includes(action)
        ? { ...m, ...taskActionPatch(m, userId, action, new Date().toISOString()) } : m) }));
    } else {
      await call('completeTask', { id, action, ...(isSparkNotes ? { expectedPairId: coupleId } : {}) });
      await refresh();
    }
  }, [coupleId, preview, refresh, userId]);
  const convertTaskToMemory = useCallback(async (id: string) => {
    if (!coupleId || !isSparkNotes || preview) throw new Error('Ortak anılar şu anda kullanılamıyor.');
    const result = await call<{ created: boolean }>('convertTaskToMemory', { id, expectedPairId: coupleId });
    await refresh();
    return result;
  }, [coupleId, preview, refresh]);
  const addMemory = async (draft: MemoryDraft, taskId?: string) => {
    if (!coupleId) throw new Error('Önce partnerinle eşleş.');
    if (preview) {
      if (taskId && !data.messages.some(m => m.id === taskId && taskActions(m, userId).includes('complete'))) throw new Error('Bu görev için bu işlemi yapamazsın.');
      const id = Crypto.randomUUID();
      setData(d => ({ ...d, memories: [{ id, couple_id: coupleId, author_id: userId, note: draft.note.trim(), place: draft.place.trim(),
        happened_on: draft.happened_on, latitude: draft.latitude, longitude: draft.longitude,
        photo_path: '', photo_url: draft.base64 ? `data:${draft.mimeType || 'image/jpeg'};base64,${draft.base64}` : draft.uri, created_at: new Date().toISOString() }, ...d.memories].sort((a,b) => b.happened_on.localeCompare(a.happened_on)),
        messages: d.messages.map(m => m.id === taskId ? { ...m, ...taskActionPatch(m, userId, 'complete', new Date().toISOString()), memory_id: id } : m) }));
    } else { await saveMemory(draft, taskId); await refresh(); }
  };
  const removeMemory = async (id: string) => {
    if (preview) setData(d => ({ ...d, memories: d.memories.filter(m => m.id !== id), messages: d.messages.map(m => m.memory_id === id ? { ...m, memory_id: null } : m) }));
    else {
      await call('deleteMemory', { id });
      await refresh();
    }
  };
  const disconnect = async () => {
    if (preview) { setData(makeDemo(true)); return; }
    // Local GPS failures must not prevent the server from revoking both users' access.
    await haltLocalTracking().catch(() => {});
    await call('disconnectPair'); chatDraft.setScope(undefined); clearPhotoCache(); await refresh();
  };
  const deleteAccount = async () => {
    if (preview) { await AsyncStorage.removeItem(DEMO_KEY); await exit(); return; }
    await haltLocalTracking().catch(() => {});
    await call('deleteAccount');
    await signOutAccount(); chatDraft.setScope(undefined); clearPhotoCache(); epoch.current++; setSession(null); setData(EMPTY_DATA);
  };
  return <Context.Provider value={{ chatDraft, draftScope, ready, session, preview, data, userId, startup, pairCheckUnavailable: pair.status === 'unavailable', pairCheckAttempt, retryPairStartup, coupleId, pendingInvite: pair.status === 'pending' && pair.pairId === coupleId ? pair.invite : undefined, sync, error, setError, ...(isSparkNotes && !preview ? { dailyMemories, addDailyMemory, updateDailyMemory, deleteDailyMemory, convertTaskToMemory } : {}), openPreview, exit, refresh, send, actOnTask, addMemory, removeMemory, disconnect, deleteAccount }}><PairProfileProvider uid={userId} pairId={coupleId} members={data.members} preview={preview} verified={session?.user.emailVerified}>{children}</PairProfileProvider></Context.Provider>;
}
export function useApp() { const value = useContext(Context); if (!value) throw new Error('Provider missing'); return value; }

