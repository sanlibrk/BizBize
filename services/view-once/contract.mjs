/** No production entry point. The repository must commit before resolving write(). */
const pairID=/^[A-F0-9]{12}$/;
const messageID=/^[a-zA-Z0-9_-]{1,100}$/;
const uid=/^[a-zA-Z0-9_-]{1,128}$/;
export const VIEW_ONCE_SECONDS=Object.freeze([15,30,60,90,120]);
const RETRACT_MS=15*60*1000;
export class OnceError extends Error {
  constructor(code) { super(code); this.code=code; }
}
const refuse=code=>{throw new OnceError(code);};
function checkScope(scope) {
  if (!pairID.test(scope?.pairId??'')||!messageID.test(scope?.messageId??'')||
    !uid.test(scope?.uid??'')||scope?.emailVerified!==true) refuse('unavailable');
}
async function eligiblePartner(tx,{pairId,uid:member}) {
  const pair=await tx.pair(pairId);
  if(pair?.status!=='active'||!Array.isArray(pair.members)||pair.members.length!==2||
    new Set(pair.members).size!==2||!pair.members.includes(member))return null;
  const other=pair.members.find(it=>it!==member);
  if (typeof other!=='string'||!uid.test(other))return null;
  const [own,peer,a,b]=await Promise.all([tx.profile(member),tx.profile(other),tx.blocked(member,other),tx.blocked(other,member)]);
  if(own?.pair_id!==pairId||peer?.pair_id!==pairId||a||b)return null;
  return other;
}
async function partner(tx,scope) {
  return await eligiblePartner(tx,scope) ?? refuse('unavailable');
}
export function makeViewOnce({repository, validatePhoto, now=Date.now}) {
  // Caller injects signed-token-derived identity; no UID accepted from a request body.
  return {
    async send(scope,bytes,seconds) {
      checkScope(scope);
      if(!VIEW_ONCE_SECONDS.includes(seconds)) refuse('invalid-duration');
      const photo=validatePhoto(bytes);
      if (!photo) refuse('invalid-photo');
      return repository.write(async tx=>{
        const recipient=await partner(tx,scope);
        const existing=await tx.message(scope.pairId,scope.messageId);
        if(existing) {
          if(existing.view_once===true&&existing.author_id===scope.uid)return {id:scope.messageId};
          refuse('unavailable');
        }
        const at=now(), expiresAt=at+seconds*1000;
        tx.createPayload(scope.pairId,scope.messageId,{
          author:scope.uid,recipient,bytes:photo.bytes,expiresAt,
        });
        tx.createMessage(scope.pairId,scope.messageId,{
          id:scope.messageId,couple_id:scope.pairId,author_id:scope.uid,kind:'text',body:'Tek seferlik fotoğraf',
          view_once:true,view_once_expires_at:new Date(expiresAt).toISOString(),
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
      // query or a pair/account invalidation job. Revalidate live availability
      // in each write transaction; candidate IDs alone never authorize deletion.
      // No Firestore TTL policy and no client-accessible cleanup route.
      if (!Array.isArray(candidates)||candidates.length>20) refuse('invalid-sweep');
      const cutoff=now();
      let removed=0;
      for(const candidate of candidates) {
        const {pairId,messageId}=candidate??{};
        if(typeof pairId!=='string'||typeof messageId!=='string'||!pairID.test(pairId)||!messageID.test(messageId))continue;
        const cleaned=await repository.write(async tx=>{
          const [payload,message]=await Promise.all([tx.payload(pairId,messageId),tx.message(pairId,messageId)]);
          if(!payload)return false;
          const pending=message?.view_once===true&&!message.view_once_opened_at&&message.author_id===payload.author;
          const timely=Number.isFinite(payload.expiresAt)&&payload.expiresAt>cutoff;
          if(pending&&timely&&typeof payload.author==='string'&&uid.test(payload.author)&&
            typeof payload.recipient==='string'&&uid.test(payload.recipient)&&
            await eligiblePartner(tx,{pairId,uid:payload.author})===payload.recipient)return false;
          tx.deletePayload(pairId,messageId);
          if(pending)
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
