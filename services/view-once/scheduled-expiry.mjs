// Scheduled/one-shot expiry only. No HTTP handler and no photo-byte reads.
import {payloadCandidate, MAINTENANCE_PAGE_SIZE} from './maintenance.mjs';

export const MAX_EXPIRY_PAGES = 4;
export function makeScheduledExpiry({db, projectId, now = Date.now}) {
  if (!projectId || db?.projectId !== projectId) throw new TypeError('Wrong Firestore project');
  return async function run() {
    const cutoff = now();
    if (!Number.isSafeInteger(cutoff) || cutoff <= 0) throw new TypeError('Invalid expiry cutoff');
    const totals = {scanned:0, removed:0, backlogPossible:false};
    // Progress via a cursor even if a candidate changed after the initial query.
    // A future run starts at the beginning to retry every eligible record.
    let after;
    for (let page=0; page<MAX_EXPIRY_PAGES; page++) {
      let query = db.collectionGroup('viewOncePayloads')
        .where('expiresAt','<=',cutoff).orderBy('expiresAt').select('expiresAt').limit(MAINTENANCE_PAGE_SIZE);
      if (after) query = query.startAfter(after);
      const {docs} = await query.get();
      const paths = docs.map(doc => doc.ref.path);
      if (paths.length > MAINTENANCE_PAGE_SIZE || new Set(paths).size !== paths.length)
        throw new TypeError('Unexpected expiry page');
      const candidates = paths.map(payloadCandidate);
      totals.scanned += paths.length;
      for (const {pairId, messageId} of candidates) {
        const pair = db.doc('sparkPairs/'+pairId);
        const payload = pair.collection('viewOncePayloads').doc(messageId);
        const message = pair.collection('messages').doc(messageId);
        const removed = await db.runTransaction(async tx=>{
          const [p] = await tx.getAll(payload, {fieldMask:['expiresAt','author']});
          const expiration = p.get('expiresAt');
          if (!p.exists || !Number.isSafeInteger(expiration) || expiration > cutoff) return false;
          const [m] = await tx.getAll(message, {fieldMask:['view_once','view_once_opened_at','author_id']});
          tx.delete(payload);
          if (m.exists && m.get('view_once')===true && !m.get('view_once_opened_at') &&
              typeof p.get('author')==='string' && m.get('author_id')===p.get('author')) {
            tx.update(message,{view_once_expired:true});
          }
          return true;
        },{maxAttempts:3});
        if (removed) totals.removed++;
      }
      if (paths.length < MAINTENANCE_PAGE_SIZE) return totals;
      after = docs.at(-1);
    }
    totals.backlogPossible = true;
    return totals;
  };
}
