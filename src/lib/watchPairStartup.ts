import { doc, onSnapshot, Timestamp } from 'firebase/firestore';
import { isSparkNotes, services } from './firebase';
import { checkPairDocument, type PairStartup } from './pairStartup';

/** Check only own profile and its current pair. A cached absence is not proof of being unpaired. */
export function watchPairStartup(uid: string, receive: (next: PairStartup) => void) {
  const db = services().firestore;
  let active = true;
  let pairGeneration = 0;
  let pointer: string | undefined;
  let stopPair: (() => void) | undefined;
  const report = (next: PairStartup) => { if (active) receive(next); };
  const failed = () => report({ status: 'unavailable' });
  const stopUser = onSnapshot(doc(db, isSparkNotes ? 'sparkUsers' : 'users', uid), { includeMetadataChanges: true }, snapshot => {
    if (!active || snapshot.metadata.fromCache || snapshot.metadata.hasPendingWrites) return;
    const next: unknown = snapshot.data()?.[isSparkNotes ? 'pair_id' : 'couple_id'];
    if (typeof next === 'string' && next && next === pointer) return;
    const generation = ++pairGeneration;
    stopPair?.();
    stopPair = undefined;
    pointer = undefined;
    if (next == null) { report({ status: 'unpaired' }); return; }
    if (typeof next !== 'string' || !next || next.includes('/')) { failed(); return; }
    pointer = next;
    report({ status: 'checking' });
    stopPair = onSnapshot(doc(db, isSparkNotes ? 'sparkPairs' : 'couples', next), { includeMetadataChanges: true }, pair => {
      if (!active || generation !== pairGeneration || pair.metadata.fromCache || pair.metadata.hasPendingWrites) return;
      const data = pair.data();
      report(checkPairDocument(uid, next, data ? {
        status: data.status,
        members: data.members,
        expiresAtMillis: data.expires_at instanceof Timestamp ? data.expires_at.toMillis() : undefined,
      } : undefined, isSparkNotes));
    }, () => { if (generation === pairGeneration) failed(); });
  }, failed);
  return () => { active = false; stopUser(); stopPair?.(); };
}
