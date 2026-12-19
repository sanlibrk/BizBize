/** Local prototype only. Do not mount on the scheduled production push Worker. */
import { OnceError, VIEW_ONCE_SECONDS } from './contract.mjs';
const jsonHeaders={'content-type':'application/json','cache-control':'no-store, max-age=0','pragma':'no-cache','x-content-type-options':'nosniff'};
const json=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:jsonHeaders});
const MAX_BODY=162_000;
const JPEG=/^[A-Za-z0-9+/]+={0,2}$/;
async function readBounded(req) {
  const reader=req.body?.getReader();
  if(!reader)throw new TypeError('body');
  const decoder=new TextDecoder('utf-8',{fatal:true}); let str='',size=0;
  try {
    for (;;) {
      const {value,done}=await reader.read();
      if(done)break;
      size+=value.byteLength;
      if(size>MAX_BODY)throw new TypeError('body size');
      str+=decoder.decode(value,{stream:true});
    }
    return JSON.parse(str+decoder.decode());
  } catch (e) {await reader.cancel().catch(()=>{});throw e;}
}
export function makeViewOnceWorkerRoute({enabled=false,verifyIdentity,service}) {
  return async req=>{
    if(!enabled)return json({error:'not-found'},404);
    const url=new URL(req.url);
    const action = /^\/v1\/view-once\/(send|open|retract)$/.exec(url.pathname)?.[1];
    if(!action)return json({error:'not-found'},404);
    if(req.method!=='POST'||!/^application\/json(?:;|$)/i.test(req.headers.get('content-type')??''))return json({error:'method-not-allowed'},405);
    const bearer=req.headers.get('authorization')?.match(/^Bearer ([A-Za-z0-9_.-]{40,8192})$/)?.[1];
    if(!bearer)return json({error:'unauthenticated'},401);
    try {
      const identity=await verifyIdentity(bearer);
      if(identity?.emailVerified!==true||!identity.uid)return json({error:'unauthenticated'},401);
      const body=await readBounded(req);
      if (!body||typeof body!=='object'||Array.isArray(body)||Object.keys(body).some(k=>!['pairId','messageId','jpeg','seconds'].includes(k))||typeof body.pairId!=='string'||typeof body.messageId!=='string')return json({error:'invalid'},400);
      const scope={uid:identity.uid,emailVerified:identity.emailVerified,pairId:body.pairId,messageId:body.messageId};
      if(action==='send') {
        if(!VIEW_ONCE_SECONDS.includes(body.seconds)||typeof body.jpeg!=='string'||body.jpeg.length>160_000||!JPEG.test(body.jpeg))return json({error:'invalid'},400);
        return json(await service.send(scope,Uint8Array.from(atob(body.jpeg),c=>c.charCodeAt(0)),body.seconds));
      }
      if('jpeg' in body || 'seconds' in body)return json({error:'invalid'},400);
      if(action==='retract')return json(await service.retract(scope));
      const bytes=await service.open(scope);
      return new Response(bytes,{headers:{...jsonHeaders,'content-type':'image/jpeg','content-disposition':'inline'}});
    } catch(e) {
      if(e instanceof OnceError)return json({error:e.code},['invalid-photo','invalid-duration'].includes(e.code)?400:404);
      if(e instanceof SyntaxError||e instanceof TypeError)return json({error:'invalid'},400);
      return json({error:'unavailable'},503);
    }
  };
}
