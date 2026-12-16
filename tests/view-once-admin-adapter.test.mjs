import test from 'node:test';
import assert from 'node:assert/strict';
import {makeViewOnceAdminIdentity,makeViewOnceAdminRepository} from '../services/view-once/admin-adapter.mjs';

test('binding uses explicit project and SDK revocation/disabled-account check', async()=>{
  const auth={app:{options:{projectId:'demo'}},verifyIdToken:async(token, checkRevoked)=>{
    assert.equal(checkRevoked,true);
    if(token==='revoked')throw new Error('revoked');
    return {uid:'user_1',aud:token==='foreign'?'else':'demo',email_verified:token!=='unverified'};
  }};
  assert.throws(()=>makeViewOnceAdminIdentity(auth,'foreign'),/Wrong Firebase/);
  const identity=makeViewOnceAdminIdentity(auth,'demo');
  assert.deepEqual(await identity('ok'),{uid:'user_1',emailVerified:true});
  for(const token of ['revoked','foreign','unverified'])assert.equal(await identity(token),null);
});

test('adapter waits for commit, converts Firestore bytes and replaces tombstones',async()=>{
  const ref=path=>({path,collection:key=>({doc:id=>ref(path+'/'+key+'/'+id)})});
  let allowCommit, signalPrepared, committed=false, observed=false;
  const ready=new Promise(resolve=>{signalPrepared=resolve;});
  const commit=new Promise(resolve=>{allowCommit=resolve;});
  const changes=[];
  const db={projectId:'demo',doc:ref,runTransaction:async(f,cfg)=>{
    assert.equal(cfg.maxAttempts,5);
    const result=await f({
      get:async handle=>({data:()=>({bytes:Buffer.from([7])}),exists:handle.path.includes('sparkBlocks')}),
      create:(...args)=>changes.push(['create',...args]),
      set:(...args)=>changes.push(['set',...args]),
      delete:(...args)=>changes.push(['delete',...args]),
    });
    signalPrepared();
    await commit;
    committed=true;
    return result;
  }};
  const repository=makeViewOnceAdminRepository({db,projectId:'demo',serverTimestamp:()=>123});
  assert.throws(()=>makeViewOnceAdminRepository({db,projectId:'foreign',serverTimestamp:()=>123}),/Wrong Firestore/);
  const result=repository.write(async tx=>{
    assert.equal(await tx.blocked('u','v'),true);
    const payload=await tx.payload('ABCDEF123456','x');
    assert.deepEqual(payload.bytes,Uint8Array.of(7));
    tx.createPayload('ABCDEF123456','y',payload);
    tx.createMessage('ABCDEF123456','y',{view_once:true});
    tx.deletePayload('ABCDEF123456','x');
    tx.replaceWithTombstone('ABCDEF123456','x',{body:'Bu mesaj silindi'});
    return payload.bytes;
  }).then(bytes=>{assert.equal(committed,true);observed=true;return bytes;});
  await ready;
  assert.equal(observed,false);
  allowCommit();
  assert.deepEqual(await result,Uint8Array.of(7));
  assert.deepEqual(changes.map(([type,r,d])=>[type,r.path,d]),[
    ['create','sparkPairs/ABCDEF123456/viewOncePayloads/y',{bytes:Buffer.from([7])}],
    ['create','sparkPairs/ABCDEF123456/messages/y',{view_once:true,server_created_at:123}],
    ['delete','sparkPairs/ABCDEF123456/viewOncePayloads/x',undefined],
    ['set','sparkPairs/ABCDEF123456/messages/x',{body:'Bu mesaj silindi',deleted_at:123}],
  ]);
});
