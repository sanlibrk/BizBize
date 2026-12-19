import assert from 'node:assert/strict';
import test from 'node:test';
import {makeViewOnceServer} from '../services/view-once/server-entry';

test('composed server remains dark without enablement and does not run cleanup', async () => {
 const projectId='demo-biz-once-server';
 const auth={app:{options:{projectId}},verifyIdToken(){assert.fail('No auth request while disabled');}};
 const db={projectId,collectionGroup(){assert.fail('No query while disabled');},runTransaction(){assert.fail('No write while disabled');}};
 const app=makeViewOnceServer({auth,db,projectId,serverTimestamp:()=>0});
 assert.equal((await app.fetch(new Request('https://example.invalid/v1/view-once/send',{method:'POST'}))).status,404);
 assert.deepEqual(await app.runExpiryPage(),{scanned:0,removed:0});
 assert.throws(()=>makeViewOnceServer({auth,db,projectId:'other-project',serverTimestamp:()=>0}),/Wrong Firebase Auth project/);
});

test('enabled local composition verifies current identity, rejects invalid JPEG and uses an ID-only expiry query', async () => {
 const projectId='demo-biz-once-server';
 const calls: unknown[][]=[];
 const auth={app:{options:{projectId}},async verifyIdToken(token:string,checkRevoked:boolean) {
   assert.equal(checkRevoked,true);
   return {aud:projectId,uid:'sender',email_verified:token==='a'.repeat(40)};
 }};
 const query={
   where(...args:unknown[]){calls.push(['where',...args]);return query;},
   orderBy(...args:unknown[]){calls.push(['orderBy',...args]);return query;},
   select(...args:unknown[]){calls.push(['select',...args]);return query;},
   limit(...args:unknown[]){calls.push(['limit',...args]);return query;},
   async get(){return {docs:[]};},
 };
 const db={projectId,collectionGroup(id:string){calls.push(['collectionGroup',id]);return query;},
   runTransaction(){assert.fail('Invalid content and an empty expiry page never write');}};
 const app=makeViewOnceServer({auth,db,projectId,serverTimestamp:()=>0,enabled:true,now:()=>1000});
 const request=(letter:string)=>new Request('https://example.invalid/v1/view-once/send',{method:'POST',headers:{
   authorization:'Bearer '+letter.repeat(40),'content-type':'application/json',
 },body:JSON.stringify({pairId:'ABCDEF123456',messageId:'photo',jpeg:'YQ==',seconds:60})});
 assert.equal((await app.fetch(request('b'))).status,401);
 assert.equal((await app.fetch(request('a'))).status,400);
 assert.deepEqual(await app.runExpiryPage(),{scanned:0,removed:0});
 assert.deepEqual(calls,[['collectionGroup','viewOncePayloads'],['where','expiresAt','<=',1000],['orderBy','expiresAt'],['select'],['limit',4]]);
});
