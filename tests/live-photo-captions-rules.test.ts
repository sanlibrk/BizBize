import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {assertFails,assertSucceeds,initializeTestEnvironment} from '@firebase/rules-unit-testing';
import {Bytes,doc,getDocFromServer,setDoc} from 'firebase/firestore';

for (const enabled of [false,true])test('photo caption; candidate='+enabled,{skip:!process.env.FIRESTORE_EMULATOR_HOST},async()=>{
  const pid='AABBCC123456', sender='alice', recipient='bob';
  const env=await initializeTestEnvironment({projectId:enabled?'demo-caption-candidate':'demo-caption-live',firestore:{
    rules:await readFile(enabled?'firebase/rules-candidates/ios-photo-captions-1219.rules':'firebase/rules-candidates/ios-receipts-1219.rules','utf8')}});
  try {
    const client=(uid:string)=>env.authenticatedContext(uid,{email_verified:true}).firestore();
    const path=(db:ReturnType<typeof client>,id:string)=>doc(db,'sparkPairs',pid,'messages',id);
    const a=client(sender),b=client(recipient),stranger=client('out');
    await env.withSecurityRulesDisabled(async svc=>{
      const db=svc.firestore();
      await setDoc(doc(db,'sparkPairs',pid),{members:[sender,recipient],status:'active'});
      await setDoc(doc(db,'sparkUsers',sender),{pair_id:pid});
      await setDoc(doc(db,'sparkUsers',recipient),{pair_id:pid});
    });
    const fields={couple_id:pid,author_id:sender,kind:'text',completed_at:null,memory_id:null,
      created_at:new Date().toISOString(),photo_bytes:Bytes.fromUint8Array(new Uint8Array(30)),photo_width:2,photo_height:3};
    await assertSucceeds(setDoc(path(a,'ordinary'),{...fields,id:'ordinary',body:'Fotoğraf'}));
    const caption={...fields,id:'caption',body:'Birlikte ilk kahvemiz'};
    if(enabled) {
      await assertSucceeds(setDoc(path(a,'caption'),caption));
      assert.equal((await assertSucceeds(getDocFromServer(path(b,'caption')))).data()?.body,caption.body);
      await assertFails(getDocFromServer(path(stranger,'caption')));
    } else await assertFails(setDoc(path(a,'caption'),caption));
    await assertFails(setDoc(path(stranger,'outside'),{...caption,id:'outside',author_id:'out'}));
    await assertFails(setDoc(path(a,'too-long'),{...caption,id:'too-long',body:'x'.repeat(241)}));
    await assertFails(setDoc(path(a,'not-once'),{...caption,id:'not-once',view_once:true}));
    await assertFails(setDoc(path(a,'not-sticker'),{...caption,id:'not-sticker',photo_sticker:true,photo_width:3}));
  } finally {await env.cleanup();}
});
