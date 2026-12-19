/** No production entry point. The repository must commit before resolving write(). */
const pairID=/^[A-F0-9]{12}$/;
const messageID=/^[a-zA-Z0-9_-]{1,100}$/;
const uid=/^[a-zA-Z0-9_-]{1,128}$/;
export const READ_WINDOW_MS=24*60*60*1000;
const RETRACT_MS=15*60*1000;
export class OnceError extends Error {
  constructor(code) { super(code); this.code=code; }
}
const refuse=code=>{throw new OnceError(code);};
function checkScope(scope) {
  if (!pairID.test(scope?.pairId??'')||!messageID.test(scope?.messageId??'')||
    !uid.test(scope?.uid??'')||scope?.emailVerified!==true) refuse('unavailable');
}
async function partner(tx,{pairId,uid}) {
  const pair=await tx.pair(pairId);
  if(pair?.status!=='active'||!Array.isArray(pair.members)||pair.members.length!==2||
    new Set(pair.members).size!==2||!pair.members.includes(uid))refuse('unavailable');
  const other=pair.members.find(it=>it!==uid);
  if (!/^[a-zA-Z0-9_-]{1,128}$/.test(other??''))refuse('unavailable');
  const [own,peer,a,b]=await Promise.all([tx.profile(uid),tx.profile(other),tx.blocked(uid,other),tx.blocked(other,uid)]);
  if(own?.pair_id!==pairId||peer?.pair_id!==pairId||a||b)refuse('unavailable');
  return other;
}
export function makeViewOnce({repository, validatePhoto, now=Date.now}) {
  // Caller injects signed-token-derived identity; no UID accepted from a request body.
  return {
    async send(scope,bytes) {
      checkScope(scope);
      const photo=validatePhoto(bytes);
      if (!photo) refuse('invalid-photo');
      const at=now();
      return repository.write(async tx=>{
        const recipient=await partner(tx,scope);
        const existing=await tx.message(scope.pairId,scope.messageId);
        if(existing) {
          if(existing.view_once===true&&existing.author_id===scope.uid)return {id:scope.messageId};
          refuse('unavailable');
        }
        tx.createPayload(scope.pairId,scope.messageId,{
          author:scope.uid,recipient,bytes:photo.bytes,expiresAt:at+READ_WINDOW_MS,
        });
        tx.createMessage(scope.pairId,scope.messageId,{
          id:scope.messageId,couple_id:scope.pairId,author_id:scope.uid,kind:'text',body:'Tek seferlik fotoğraf',
          view_once:true,view_once_expires_at:new Date(at+READ_WINDOW_MS).toISOString(),
          completed_at:null,memory_id:null,created_at:new Date(at).toISOString(),
        });
        return {id:scope.messageId};
      });
    },
    async retract(scope) {
      checkScope(scope);
      return repository.write(async tx=>{
        await partner(tx,scope);
        const message=await tx.message(scope.pairId,scope.messageId);
        if(message?.author_id!==scope.uid||message.view_once!==true) refuse('unavailable');
        // The view-once marker and created_at are written only by the trusted sender.
        const created=Date.parse(message.created_at), current=now();
        if(!Number.isFinite(created)||current<created||current-created>=RETRACT_MS) refuse('unavailable');
        const tombstone={
          id:scope.messageId,couple_id:scope.pairId,author_id:scope.uid,kind:'text',
          body:'Bu mesaj silindi',completed_at:null,memory_id:null,created_at:message.created_at,
        };
        if(message.server_created_at!=null) tombstone.server_created_at=message.server_created_at;
        tx.deletePayload(scope.pairId,scope.messageId);
        // Trusted adapter sets deleted_at to its server write timestamp and replaces instead of merging.
        tx.replaceWithTombstone(scope.pairId,scope.messageId,tombstone);
        return {id:scope.messageId};
      });
    },
    async sweepExpired(candidates) {
      // Trusted maintenance input only: gather candidates from a bounded server
      // query, then check revision/proven expiry again in each write transaction.
      // No Firestore TTL policy and no client-accessible cleanup route.
      if (!Array.isArray(candidates)||candidates.length>20) refuse('invalid-sweep');
      const cutoff=now();
      let removed=0;
      for(const candidate of candidates) {
        const {pairId,messageId}=candidate??{};
        if(!pairID.test(pairId??'')||!messageID.test(messageId??''))continue;
        const cleaned=await repository.write(async tx=>{
          const [payload,message]=await Promise.all([tx.payload(pairId,messageId),tx.message(pairId,messageId)]);
          if(!payload)return false;
          if(message && Number.isFinite(payload.expiresAt) && payload.expiresAt>cutoff)return false;
          tx.deletePayload(pairId,messageId);
          if(message?.view_once===true && !message.view_once_opened_at)
            tx.patchMessage(pairId,messageId,{view_once_expired:true});
          return true;
        });
        if(cleaned)removed++;
      }
      return removed;
    },
    async open(scope) {
      checkScope(scope);
      // Bytes are not transmitted until the single transaction resolves after commit.
      // Losing the committed response is deliberately not recoverable.
      const result=await repository.write(async tx=>{
        const author=await partner(tx,scope);
        const [message,payload]=await Promise.all([tx.message(scope.pairId,scope.messageId),tx.payload(scope.pairId,scope.messageId)]);
        if(message?.view_once!==true||message.author_id!==author||message.view_once_opened_at||
          !payload||payload.recipient!==scope.uid||payload.author!==author) refuse('unavailable');
        // A retried transaction must not reuse the request start time.
        const at=now();
        tx.deletePayload(scope.pairId,scope.messageId);
        if (!(payload.expiresAt>at)) {
          tx.patchMessage(scope.pairId,scope.messageId,{view_once_expired:true});
          return null;
        }
        tx.patchMessage(scope.pairId,scope.messageId,{view_once_opened_at:new Date(at).toISOString()});
        return {bytes:payload.bytes,expiresAt:payload.expiresAt};
      });
      // A delayed commit may consume an expiring payload without releasing it.
      if (!result || !(result.expiresAt>now())) refuse('unavailable');
      return result.bytes;
    },
  };
}
