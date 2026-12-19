/**
 * Server composition for a trusted Firebase Admin runtime, not deployed.
 * Import this from a server process only; never from the client or a push route.
 */
import { cleanPrivateJpeg, MAX_PRIVATE_PHOTO_BYTES } from '../../src/lib/privatePhoto';
import { makeViewOnceAdminIdentity, makeViewOnceAdminRepository } from './admin-adapter.mjs';
import { makeViewOnce } from './contract.mjs';
import { makeViewOnceWorkerRoute } from './worker-route.mjs';
import { makeViewOnceExpiryJob, MAINTENANCE_PAGE_SIZE } from './maintenance.mjs';

type PathQuery = {
  where(field: string, op: '<=', value: number): PathQuery;
  orderBy(field: string): PathQuery;
  select(...fields: string[]): PathQuery;
  limit(count: number): PathQuery;
  get(): Promise<{docs: {ref: {path: string}}[]}>;
};
type Binding = {
  auth: {app?: {options?: {projectId?: string}}; verifyIdToken(token: string, checkRevoked: boolean): Promise<unknown>};
  db: {projectId?: string; collectionGroup(id: string): PathQuery};
  projectId: string;
  serverTimestamp: () => unknown;
  enabled?: boolean;
  now?: () => number;
};

export function makeViewOnceServer({auth,db,projectId,serverTimestamp,enabled=false,now=Date.now}: Binding) {
  const verifyIdentity = makeViewOnceAdminIdentity(auth, projectId);
  const repository = makeViewOnceAdminRepository({db,projectId,serverTimestamp});
  const service = makeViewOnce({repository,now,validatePhoto: (bytes: Uint8Array) =>
    bytes.length <= MAX_PRIVATE_PHOTO_BYTES ? cleanPrivateJpeg(bytes) : null});
  const runExpiryPage = makeViewOnceExpiryJob({service,now,listExpiredPaths:async ({cutoff,limit}: {cutoff:number;limit:number})=>{
    if (limit !== MAINTENANCE_PAGE_SIZE) throw new TypeError('Unexpected maintenance limit');
    // Empty projection fetches references, never stored JPEG bytes. The index
    // required by this query is not provisioned by this candidate.
    const snapshot = await db.collectionGroup('viewOncePayloads')
      .where('expiresAt','<=',cutoff).orderBy('expiresAt').select().limit(limit).get();
    return snapshot.docs.map((item: {ref: {path: string}}) => item.ref.path);
  }});
  return {
    fetch: makeViewOnceWorkerRoute({enabled,verifyIdentity,service}),
    runExpiryPage: () => enabled ? runExpiryPage() : Promise.resolve({scanned:0,removed:0}),
  };
}
