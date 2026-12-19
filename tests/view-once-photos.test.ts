import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { initializeTestEnvironment,assertFails } from '@firebase/rules-unit-testing';
import { Bytes,deleteDoc,doc, getDocFromServer, runTransaction,serverTimestamp,setDoc,updateDoc } from 'firebase/firestore';
import { makeViewOnce } from '../services/view-once/contract.mjs';
import { cleanPrivateJpeg } from '../src/lib/privatePhoto';

const photo=Uint8Array.from([255,216,255,192,0,11,8,0,8,0,12,1,1,17,0,255,218,0,8,1,1,0,0,63,0,7,255,0,255,217]);
test('view-once payloads cannot be read by participants; only one committed open returns bytes', {
  skip:!process.env.FIRESTORE_EMULATOR_HOST, timeout:45000,
},async()=>{
  const env=await initializeTestEnvironment({projectId:'demo-biz-view-once',firestore:{
    rules:await readFile('firebase/firestore.spark.rules','utf8')}});
  const pid='ABCDEF123456';
  try {
    const client=(uid:string, verified=true)=>env.authenticatedContext(uid,{email_verified:verified}).firestore();
    const sender=client('a'), receiver=client('b'), otherDevice=client('b'), stranger=client('c');
    const scope=(uid:string,messageId='one',emailVerified=true)=>({uid,pairId:pid,messageId,emailVerified});
    let clock=1_800_000_000_000;
    await env.withSecurityRulesDisabled(async ctx=>{
      const db=ctx.firestore();
      const pair=(id:string)=>doc(db,'sparkPairs',id);
      const message=(p:string,id:string)=>doc(pair(p),'messages',id);
      const payload=(p:string,id:string)=>doc(pair(p),'viewOncePayloads',id);
      const profile=(user:string)=>doc(db,'sparkUsers',user);
      const block=(a:string,b:string)=>doc(db,'sparkBlocks',a,'accounts',b);
      await Promise.all([setDoc(pair(pid),{status:'active',members:['a','b']}),setDoc(profile('a'),{pair_id:pid}),setDoc(profile('b'),{pair_id:pid})]);
      const routing=makeViewOnce({now:()=>clock,validatePhoto:cleanPrivateJpeg,repository:{
        write:(work:(port:unknown)=>Promise<unknown>)=>runTransaction(db,async t=>work({
          pair:async(p:string)=>(await t.get(pair(p))).data(), profile:async(u:string)=>(await t.get(profile(u))).data(),
          blocked:async(a:string,b:string)=>(await t.get(block(a,b))).exists(),
          message:async(p:string,id:string)=>(await t.get(message(p,id))).data(),
          payload:async(p:string,id:string)=>{const data=(await t.get(payload(p,id))).data();return data&&{...data,bytes:data.bytes.toUint8Array()};},
          createPayload:(p:string,id:string,data:{bytes:Uint8Array})=>t.set(payload(p,id),{...data,bytes:Bytes.fromUint8Array(data.bytes)}),
          createMessage:(p:string,id:string,data:Record<string,unknown>)=>t.set(message(p,id),data),
          patchMessage:(p:string,id:string,data:Record<string,unknown>)=>t.update(message(p,id),data),
          replaceWithTombstone:(p:string,id:string,data:Record<string,unknown>)=>t.set(message(p,id),{...data,deleted_at:serverTimestamp()}),
          deletePayload:(p:string,id:string)=>t.delete(payload(p,id)),
        })),
      }});
      await routing.send(scope('a'),photo,60);
      for(const sdk of [sender,receiver,otherDevice,stranger]) {
        await assertFails(getDocFromServer(doc(sdk,'sparkPairs',pid,'viewOncePayloads','one')));
      }
      await assertFails(setDoc(doc(sender,'sparkPairs',pid,'viewOncePayloads','forged'),{bytes:Bytes.fromUint8Array(photo)}));
      assert.equal((await getDocFromServer(doc(receiver,'sparkPairs',pid,'messages','one'))).data()?.photo_bytes,undefined);
      await assert.rejects(routing.open(scope('a')),/unavailable/);
      await assert.rejects(routing.open(scope('c')),/unavailable/);
      await assert.rejects(routing.open(scope('b','one',false)),/unavailable/);
      const attempts=await Promise.allSettled([routing.open(scope('b')),routing.open(scope('b'))]);
      const wins=attempts.filter(result=>result.status==='fulfilled');
      assert.equal(wins.length,1);
      assert.deepEqual(wins[0].value,photo);
      assert.equal((await getDocFromServer(payload(pid,'one'))).exists(),false);
      assert.ok((await getDocFromServer(message(pid,'one'))).data()?.view_once_opened_at);
      await assert.rejects(routing.open(scope('b')),/unavailable/);
      await routing.send(scope('a','two'),photo,60);
      await setDoc(block('b','a'),{});
      await assert.rejects(routing.open(scope('b','two')),/unavailable/);
      await routing.send(scope('a','blocked'),photo,60).then(()=>assert.fail('blocked'),()=>{});
      await deleteDoc(block('b','a'));
      clock+=60_001;
      await assert.rejects(routing.open(scope('b','two')),/unavailable/);
      assert.equal((await getDocFromServer(payload(pid,'two'))).exists(),false);
      await routing.send(scope('a','retracted'),photo,60);
      await assert.rejects(routing.retract(scope('b','retracted')),/unavailable/);
      await routing.retract(scope('a','retracted'));
      const tombstone=(await getDocFromServer(doc(receiver,'sparkPairs',pid,'messages','retracted'))).data();
      assert.equal(tombstone?.body,'Bu mesaj silindi');
      assert.ok(tombstone?.deleted_at);
      assert.equal(tombstone?.view_once,undefined);
      assert.equal((await getDocFromServer(payload(pid,'retracted'))).exists(),false);
      await assert.rejects(routing.open(scope('b','retracted')),/unavailable/);
      await routing.send(scope('a','too-late'),photo,60);
      clock+=15*60*1000;
      await assert.rejects(routing.retract(scope('a','too-late')),/unavailable/);
      assert.equal((await getDocFromServer(payload(pid,'too-late'))).exists(),true);

      await routing.send(scope('a','orphan'),photo,60);
      await deleteDoc(message(pid,'orphan'));
      await routing.send(scope('a','closed'),photo,60);
      assert.equal(await routing.sweepExpired([{pairId:pid,messageId:'orphan'},{pairId:pid,messageId:'closed'}]),1);
      assert.equal((await getDocFromServer(payload(pid,'orphan'))).exists(),false);
      assert.equal((await getDocFromServer(payload(pid,'closed'))).exists(),true);
      const sweep=async (id:string)=>routing.sweepExpired([{pairId:pid,messageId:id}]);
      await assert.rejects(routing.sweepExpired(Array.from({length:21},()=>({pairId:pid,messageId:'closed'}))),/invalid-sweep/);
      await updateDoc(pair(pid),{status:'closed'});
      await assert.rejects(routing.open(scope('b','closed')),/unavailable/);
      assert.equal(await sweep('closed'),1);
      assert.equal(await sweep('closed'),0); // idempotent retry
      assert.equal((await getDocFromServer(payload(pid,'closed'))).exists(),false);
      assert.equal((await getDocFromServer(message(pid,'closed'))).data()?.view_once_expired,true);
      await updateDoc(pair(pid),{status:'active'});

      for(const uid of ['a','b']) {
        const replaced='replaced-'+uid, removed='deleted-'+uid;
        await routing.send(scope('a',replaced),photo,60);
        await routing.send(scope('a',removed),photo,60);
        await setDoc(profile(uid),{pair_id:'FEDCBA654321'});
        assert.equal(await sweep(replaced),1);
        assert.equal((await getDocFromServer(payload(pid,replaced))).exists(),false);
        await deleteDoc(profile(uid));
        await assert.rejects(routing.open(scope('b',removed)),/unavailable/);
        assert.equal(await sweep(removed),1);
        assert.equal((await getDocFromServer(payload(pid,removed))).exists(),false);
        await setDoc(profile(uid),{pair_id:pid});
      }
      for(const [from,to] of [['a','b'],['b','a']]) {
        const id='now-blocked-'+from;
        await routing.send(scope('a',id),photo,60);
        await setDoc(block(from,to),{});
        assert.equal(await sweep(id),1);
        assert.equal((await getDocFromServer(payload(pid,id))).exists(),false);
        await deleteDoc(block(from,to));
      }

      await routing.send(scope('a','healthy'),photo,60);
      assert.equal(await sweep('healthy'),0);
      assert.equal((await getDocFromServer(payload(pid,'healthy'))).exists(),true);
      assert.deepEqual(await routing.open(scope('b','healthy')),photo);
    });
  } finally {await env.cleanup();}
});
