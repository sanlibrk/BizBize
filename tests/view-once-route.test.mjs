import test from 'node:test';
import assert from 'node:assert/strict';
import {makeViewOnceWorkerRoute} from '../services/view-once/worker-route.mjs';
const url='https://local.invalid/v1/view-once/open';
const post=(data,auth='a'.repeat(40))=>new Request(url,{method:'POST',headers:{'authorization':'Bearer '+auth,'content-type':'application/json'},body:JSON.stringify(data)});
test('view-once route is off unless explicitly enabled',async()=>{
 const route=makeViewOnceWorkerRoute({verifyIdentity(){throw new Error('not reached');},service:{}});
 assert.equal((await route(post({}))).status,404);
});
test('view-once bytes are no-store and caller cannot choose identity',async()=>{
 let calls=0;
 const route=makeViewOnceWorkerRoute({enabled:true,verifyIdentity:async()=>({uid:'b',emailVerified:true}),service:{
  open(scope){calls++;assert.equal(scope.uid,'b');return Uint8Array.of(255,216,255,217);}
 }});
 assert.equal((await route(post({uid:'a',pairId:'ABCDEF123456',messageId:'one'}))).status,400);
 assert.equal(calls,0);
 const res=await route(post({pairId:'ABCDEF123456',messageId:'one'}));
 assert.equal(res.status,200);
 assert.match(res.headers.get('cache-control'),/no-store/);
 assert.equal(res.headers.get('content-type'),'image/jpeg');
 assert.deepEqual(new Uint8Array(await res.arrayBuffer()),Uint8Array.of(255,216,255,217));
});
