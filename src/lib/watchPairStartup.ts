import { doc, onSnapshot, Timestamp, type Firestore } from 'firebase/firestore';
import { checkPairDocument, type PairStartup } from './pairStartup';

export type PairStartupObserver = (next: PairStartup, members?: readonly string[]) => void;

/** Check only own profile and its current pair. A cached absence is not proof of being unpaired. */
export function watchPairStartup(db: Firestore, uid: string, isSparkNotes: boolean, receive: PairStartupObserver) {
  let active = true;
  let pairGeneration = 0;
  let pointer: string | undefined;
  let stopPair: (() => void) | undefined;
  const report: PairStartupObserver = (next, members) => { if (active) receive(next, members); };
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
      const checked = checkPairDocument(uid, next, data ? {
        status: data.status,
        members: data.members,
        expiresAtMillis: data.expires_at instanceof Timestamp ? data.expires_at.toMillis() : undefined,
      } : undefined, isSparkNotes);
      // Only these branches have had identity and member cardinality validated.
      report(checked, checked.status === 'paired' || checked.status === 'pending' ? data?.members as string[] : undefined);
    }, () => { if (generation === pairGeneration) failed(); });
  }, failed);
  return () => { active = false; stopUser(); stopPair?.(); };
}
