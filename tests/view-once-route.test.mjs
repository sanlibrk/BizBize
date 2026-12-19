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

test('retract delegates to the same authenticated transaction and cannot accept bytes or a claimed UID',async()=>{
 let calls=0;
 const payload={pairId:'ABCDEF123456',messageId:'one'};
 const request=data=>new Request('https://local.invalid/v1/view-once/retract',{method:'POST',headers:{
  'authorization':'Bearer '+'a'.repeat(40),'content-type':'application/json'
 },body:JSON.stringify(data)});
 const route=makeViewOnceWorkerRoute({enabled:true,verifyIdentity:async()=>({uid:'sender',emailVerified:true}),service:{
  retract(scope){calls++;assert.deepEqual(scope,{...payload,uid:'sender',emailVerified:true});return {id:scope.messageId};}
 }});
 for(const bad of [[],{}, {...payload,jpeg:'test'}, {...payload,uid:'someone-else'}]) assert.equal((await route(request(bad))).status,400);
 assert.equal(calls,0);
 const result=await route(request(payload));
 assert.equal(result.status,200);
 assert.match(result.headers.get('cache-control'),/no-store/);
 assert.deepEqual(await result.json(),{id:'one'});
 assert.equal(calls,1);
});

test('send only accepts the five selected time windows; open and retract cannot accept them',async()=>{
 const durations=[];
 const route=makeViewOnceWorkerRoute({enabled:true,verifyIdentity:async()=>({uid:'sender',emailVerified:true}),service:{
  send(scope,bytes,seconds){durations.push(seconds);assert.deepEqual([...bytes],[97]);return {id:scope.messageId};}
 }});
 const request=(action,body)=>new Request('https://local.invalid/v1/view-once/'+action,{method:'POST',
  headers:{authorization:'Bearer '+'a'.repeat(40),'content-type':'application/json'},body:JSON.stringify(body)});
 const base={pairId:'ABCDEF123456',messageId:'one'};
 for(const seconds of [undefined,0,14,16,121,'60',null,false]) assert.equal((await route(request('send',{...base,jpeg:'YQ==',seconds}))).status,400);
 for(const seconds of [15,30,60,90,120]) assert.equal((await route(request('send',{...base,jpeg:'YQ==',seconds}))).status,200);
 for(const action of ['open','retract']) assert.equal((await route(request(action,{...base,seconds:60}))).status,400);
 assert.deepEqual(durations,[15,30,60,90,120]);
});
