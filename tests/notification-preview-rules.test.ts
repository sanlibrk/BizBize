import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import { assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { Bytes, collection, deleteDoc, deleteField, doc, getDoc, getDocs, serverTimestamp, setDoc, Timestamp, updateDoc, writeBatch } from 'firebase/firestore';

test('notification preview is granted only for an opted-in live receiving registration and exact claimed plain-text event',{
  skip:!process.env.FIRESTORE_EMULATOR_HOST, timeout:40000,
},async()=>{
  const env=await initializeTestEnvironment({projectId:'demo-biz-notification-preview',firestore:{
    rules:await readFile(process.env.BIZBIZE_TASK_RULES_CANDIDATE ?? 'firebase/rules-candidates/ios-0.1.1-build7.release-candidate.rules','utf8')}});
  try {
    const pid='AABBCC123456', id='31654321-1234-4321-abcd-123456789101', alternate='32654321-1234-4321-abcd-123456789101';
    const a='alice', b='bob', r='fixtureRelay';
    const stamp=Timestamp.fromMillis(Date.now()-1500), earlier=Timestamp.fromMillis(stamp.toMillis()-1000);
    const device=(db:ReturnType<ReturnType<typeof env.authenticatedContext>['firestore']>)=>doc(db,'sparkPushDevices',b);
    const source=(db:Parameters<typeof device>[0],mid=id)=>doc(db,'sparkPairs',pid,'messages',mid);
    const owner=env.authenticatedContext(b,{email_verified:true}).firestore();
    const sender=env.authenticatedContext(a,{email_verified:true}).firestore();
    const relay=env.authenticatedContext(r,{email_verified:false}).firestore();
    const unrelated=env.authenticatedContext('noise',{email_verified:false}).firestore();
    const admin= (fn:(db:Parameters<typeof device>[0])=>Promise<unknown>)=>env.withSecurityRulesDisabled(async c=>{await fn(c.firestore());});
    const plain={id,couple_id:pid,author_id:a,kind:'text',body:'Synthetic consented text',completed_at:null,memory_id:null,
      created_at:new Date(stamp.toMillis()).toISOString(),push_queued_at:stamp};
    const profile=(uid:string)=>({owner:uid,pair_id:pid,platform:'ios',registration_id:'07654321-1234-4321-abcd-123456789102',
      optIn:true,sessionActive:true,language:'en',token:'ExpoPushToken[fixture_123456789]',optedInAt:earlier,
      expiresAt:Timestamp.fromMillis(Date.now()+120000)});
    await admin(async db=>{
      await setDoc(doc(db,'pushReleaseControl','relay'),{uid:r,enabled:true,pilotPair:pid,contentPreviewEnabled:true});
      await setDoc(doc(db,'sparkPairs',pid),{status:'active',members:[a,b]});
      await setDoc(doc(db,'sparkUsers',a),{pair_id:pid});await setDoc(doc(db,'sparkUsers',b),{pair_id:pid});
      await setDoc(device(db),profile(b));
      await setDoc(source(db),plain);
      await setDoc(source(db,alternate),{...plain,id:alternate});
      for(const mid of [id,alternate])await setDoc(doc(db,'pushReleaseQueue',mid),{pair_id:pid,sender:a,recipient:b,queued_at:stamp});
    });
    await assertFails(getDoc(source(relay)));
    await assertFails(getDocs(collection(relay,'sparkPairs',pid,'messages')));
    const claim=writeBatch(relay);
    claim.set(doc(relay,'pushReleaseDispatch',id),{claimed_at:serverTimestamp()});
    claim.set(doc(relay,'pushReleaseAccess',b),{pair_id:pid,message_id:id,claimed_at:serverTimestamp()});
    await assertSucceeds(claim.commit());
    await assertFails(getDoc(source(relay))); // default-off even with a valid claim
    await assertFails(updateDoc(device(sender),{contentPreviewAt:serverTimestamp()}));
    await assertFails(updateDoc(device(owner),{contentPreviewAt:earlier})); // no client backdating
    await assertSucceeds(updateDoc(device(owner),{contentPreviewAt:serverTimestamp()}));
    await assertFails(getDoc(source(relay))); // didn't opt in when this text was queued
    await admin(db=>updateDoc(device(db),{contentPreviewAt:earlier}));
    await assertFails(getDoc(source(relay))); // global push does not imply preview rollout
    await admin(db=>updateDoc(doc(db,'pushReleaseControl','relay'),{contentPreviewPilotPair:'010203040506'}));
    await assertFails(getDoc(source(relay)));
    await admin(db=>updateDoc(doc(db,'pushReleaseControl','relay'),{contentPreviewPilotPair:pid}));
    assert.equal((await assertSucceeds(getDoc(source(relay)))).data()?.body,plain.body);
    await admin(db=>updateDoc(doc(db,'pushReleaseControl','relay'),{contentPreviewEnabled:false}));
    await assertFails(getDoc(source(relay)));
    await admin(db=>updateDoc(doc(db,'pushReleaseControl','relay'),{contentPreviewEnabled:true}));
    await admin(db=>setDoc(source(db),{...plain,server_created_at:stamp}));
    await assertSucceeds(getDoc(source(relay)));
    for(const tracking of [{delivery_v:1},{delivery_v:1,delivered:true}]) {
      await admin(db=>setDoc(source(db),{...plain,server_created_at:stamp,...tracking}));
      await assertSucceeds(getDoc(source(relay)));
    }
    await assertFails(getDoc(source(relay,alternate)));
    await assertFails(getDoc(source(unrelated)));
    await assertFails(getDocs(collection(relay,'sparkPairs',pid,'messages')));
    for(const fields of [
      {voice_bytes:Bytes.fromUint8Array(new Uint8Array(30)),voice_seconds:1},
      {body:'Private photo caption must never be a notification preview',photo_bytes:Bytes.fromUint8Array(new Uint8Array(30)),photo_width:10,photo_height:12},
      {sticker_id:'anything'},
      {edited_at:stamp},
      {delivery_v:2},
      {delivered:true},
      {delivery_v:1,delivered:'yes'},
      {deleted_at:stamp},
      {view_once:true},
      {kind:'task'},
    ]){
      await admin(db=>setDoc(source(db),{...plain,...fields}));
      await assertFails(getDoc(source(relay)));
    }
    await admin(db=>setDoc(source(db),plain));
    await assertSucceeds(updateDoc(device(owner),{contentPreviewAt:deleteField()}));
    await assertFails(getDoc(source(relay)));
    await admin(db=>updateDoc(device(db),{contentPreviewAt:earlier}));
    await admin(db=>setDoc(doc(db,'sparkBlocks',b,'accounts',a),{pair_id:pid}));
    await assertFails(getDoc(source(relay)));
    await admin(db=>deleteDoc(doc(db,'sparkBlocks',b,'accounts',a)));
    await admin(db=>updateDoc(doc(db,'sparkPairs',pid),{status:'closed'}));
    await assertFails(getDoc(source(relay)));
    await assertSucceeds(getDoc(source(sender))); // unchanged own-record cleanup access
  }finally{await env.cleanup();}
});
