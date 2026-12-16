import { doc, onSnapshot, runTransaction, serverTimestamp, Timestamp, type DocumentReference, type DocumentSnapshot } from 'firebase/firestore';
import { backendMode, firebase, isSparkNotes } from './firebase';
import { PRESENCE_MIN_WRITE_MS, PRESENCE_OFF, type PresenceData, type PresencePrefs } from './presencePolicy';

export const presenceAvailable = Boolean(firebase) && isSparkNotes &&
  (backendMode === 'emulator' || process.env.EXPO_PUBLIC_BIZBIZE_SPARK_PRESENCE === '1');

function reference(pairId: string, uid: string) {
  if (!firebase || !presenceAvailable) throw new Error('Çevrimiçi durum henüz kullanılamıyor.');
  return doc(firebase.firestore, 'sparkPairs', pairId, 'presence', uid);
}

// Firestore terminates a listener when a stale private status is denied on attach.
// Retry while the caller keeps the foreground chat open; an absent document is allowed.
function watchStatus(ref: DocumentReference, receive: (snapshot: DocumentSnapshot) => void,
  error: () => void, retryMs: number | null) {
  let live = true;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let unsubscribe: (() => void) | undefined;
  const connect = () => {
    if (!live) return;
    unsubscribe = onSnapshot(ref, { includeMetadataChanges: true }, snapshot => {
      if (live) receive(snapshot);
    }, e => {
      if (!live) return;
      error();
      if (retryMs !== null && e.code === 'permission-denied') {
        timer = setTimeout(connect, retryMs);
      }
    });
  };
  connect();
  return () => { live = false; clearTimeout(timer); unsubscribe?.(); };
}

export function watchPresence(uid: string, pairId: string, receive: (data: PresenceData | undefined) => void,
  error: () => void, partner = false) {
  return watchStatus(reference(pairId, uid), snapshot => {
    if (snapshot.metadata.fromCache || snapshot.metadata.hasPendingWrites) { receive(undefined); return; }
    const d = snapshot.data();
    const present = d?.pair_id === pairId ? {
      online_enabled: d.online_enabled === true,
      last_seen_enabled: d.last_seen_enabled === true,
      signalMs: d.signal_at instanceof Timestamp ? d.signal_at.toMillis() : null,
    } : { ...PRESENCE_OFF, signalMs: null };
    receive(present);
  }, error, partner ? 15_000 : null);
}

export async function setPresencePreference(uid: string, pairId: string, key: keyof PresencePrefs, enabled: boolean) {
  const ref = reference(pairId, uid);
  await runTransaction(ref.firestore, async transaction => {
    const d = (await transaction.get(ref)).data();
    const previous = d?.pair_id === pairId ? d : PRESENCE_OFF;
    if (previous[key] === enabled) return;
    transaction.set(ref, {
      pair_id: pairId,
      online_enabled: previous.online_enabled === true,
      last_seen_enabled: previous.last_seen_enabled === true,
      [key]: enabled,
      // Don't disclose activity from before a new privacy preference was applied.
      signal_at: null,
    });
  });
}

export async function pingPresence(uid: string, pairId: string, stillForeground: () => boolean) {
  if (!stillForeground()) return;
  const ref = reference(pairId, uid);
  // Transactions fail offline instead of queueing a stale foreground event for later.
  await runTransaction(ref.firestore, async transaction => {
    if (!stillForeground()) return;
    const d = (await transaction.get(ref)).data();
    if (!stillForeground() || !d || d.pair_id !== pairId ||
        (!d.online_enabled && !d.last_seen_enabled)) return;
    const previous = d.signal_at instanceof Timestamp ? d.signal_at.toMillis() : null;
    if (previous !== null && Date.now() - previous < PRESENCE_MIN_WRITE_MS) return;
    transaction.update(ref, { signal_at: serverTimestamp() });
  }, { maxAttempts: 2 });
}


function typingRef(pairId: string, uid: string) {
  if (!firebase || !presenceAvailable) throw new Error('Çevrimiçi durum henüz kullanılamıyor.');
  return doc(firebase.firestore, 'sparkPairs', pairId, 'typing', uid);
}

export function watchTyping(pairId: string, uid: string, receive: (at: number | null) => void) {
  return watchStatus(typingRef(pairId, uid), snapshot => {
    const stamp = snapshot.data()?.signal_at;
    receive(!snapshot.metadata.fromCache && !snapshot.metadata.hasPendingWrites && stamp instanceof Timestamp ? stamp.toMillis() : null);
  }, () => receive(null), 5_000);
}

export async function updateTyping(pairId: string, uid: string, session: string, typing: () => boolean) {
  const ref = typingRef(pairId, uid);
  await runTransaction(ref.firestore, async transaction => {
    if (!typing()) return;
    const before = (await transaction.get(ref)).data();
    const stamp = before?.signal_at;
    if (!typing() || (stamp instanceof Timestamp && Date.now() - stamp.toMillis() < 4_100)) return;
    transaction.set(ref, { session_id: session, signal_at: serverTimestamp() });
  }, { maxAttempts: 2 });
}

export async function stopTyping(pairId: string, uid: string, session: string, typing: () => boolean) {
  const ref = typingRef(pairId, uid);
  await runTransaction(ref.firestore, async transaction => {
    if (!typing() && (await transaction.get(ref)).data()?.session_id === session && !typing()) transaction.delete(ref);
  }, { maxAttempts: 2 });
}
