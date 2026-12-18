import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { Bytes, deleteDoc, deleteField, doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { cleanPrivateJpeg, MAX_PRIVATE_PHOTO_BYTES, validPrivatePhoto, PHOTO_PLACEHOLDER } from '../src/lib/privatePhoto';

// Structural JPEG fixture; native device gallery/camera encode/decode remains a separate test.
const sentinelJpeg = new Uint8Array([
  255,216, 255,225,0,8, 71,80,83,1,2,3, 255,254,0,5, 65,66,67,
  255,192,0,11, 8,0,8,0,12,1,1,17,0, 255,218,0,8,1,1,0,0,63,0, 7,255,0,255,217,
]);
test('JPEG policy strips GPS/EXIF and comments, validates dimensions and rejects trailing data',()=>{
  const clean=cleanPrivateJpeg(sentinelJpeg)!;
  assert.equal(clean.width,12); assert.equal(clean.height,8);
  assert.equal(clean.bytes.includes(225),false); assert.equal(clean.bytes.includes(254),false);
  assert.equal(validPrivatePhoto(clean),true);
  assert.equal(validPrivatePhoto({...clean,width:13}),false);
  assert.equal(validPrivatePhoto({...clean,bytes:sentinelJpeg}),false);
  assert.equal(cleanPrivateJpeg(Uint8Array.from([...sentinelJpeg,65])),null);
  const oversizedDimension=Uint8Array.from(sentinelJpeg); oversizedDimension[26]=9;
  assert.equal(cleanPrivateJpeg(oversizedDimension),null);
  const oversized=Uint8Array.from([...sentinelJpeg.subarray(0,-2),...new Uint8Array(MAX_PRIVATE_PHOTO_BYTES),255,217]);
  assert.equal(cleanPrivateJpeg(oversized),null);
});
test('Private photos and explicit media reports preserve rules and existing erase behavior', {
  skip:!process.env.FIRESTORE_EMULATOR_HOST, timeout:45000,
},async()=>{
  const env=await initializeTestEnvironment({projectId:'demo-biz-private-photo',firestore:{
    rules:await readFile(process.env.BIZBIZE_TASK_RULES_CANDIDATE ?? 'firebase/firestore.spark.rules','utf8')}});
  try {
    const pid='ABCDEF123456';
    const fake=(uid:string,verified=true)=>env.authenticatedContext(uid,{email_verified:verified}).firestore();
    const a=fake('a'), b=fake('b'), c=fake('c'), unverified=fake('b',false);
    const pair=(db:typeof a)=>doc(db,'sparkPairs',pid);
    const ref=(db:typeof a,kind:'messages'|'notes',id='source')=>doc(pair(db),kind,id);
    const report=(db:typeof a,id:string)=>doc(db,'sparkReports',id);
    const current='107075ABCDEF';
    await env.withSecurityRulesDisabled(async ctx=>{
      const db=ctx.firestore();
      await setDoc(pair(db),{members:['a','b'],status:'active'});
      await setDoc(doc(db,'sparkUsers','a'),{pair_id:pid});
      await setDoc(doc(db,'sparkUsers','b'),{pair_id:pid});
      await setDoc(doc(db,'sparkUsers','c'),{pair_id:current});
    });
    const jpg=cleanPrivateJpeg(sentinelJpeg)!;
    const fields={photo_bytes:Bytes.fromUint8Array(jpg.bytes),photo_width:jpg.width,photo_height:jpg.height};
    const text=(id:string)=>({id,couple_id:pid,author_id:'a',kind:'text',body:PHOTO_PLACEHOLDER,
      completed_at:null,memory_id:null,created_at:new Date().toISOString()});
    const memory=(id:string)=>({id,author_id:'a',body:'Fotoğraflı anı',day:'2026-12-16',
      created_at:new Date().toISOString(),updated_at:new Date().toISOString()});
    await assertSucceeds(setDoc(ref(a,'messages'),{...text('source'),...fields}));
    await assertSucceeds(setDoc(ref(a,'notes'),{...memory('source'),...fields}));
    const caption = 'Birlikte ilk kahvemiz';
    await assertSucceeds(setDoc(ref(a,'messages','caption'),{...text('caption'),...fields,body:caption}));
    assert.equal((await assertSucceeds(getDoc(ref(b,'messages','caption')))).data()?.body,caption);
    await assertFails(getDoc(ref(c,'messages','caption')));
    await assertFails(setDoc(ref(a,'messages','too-long'),{...text('too-long'),...fields,body:'x'.repeat(241)}));
    await assertFails(updateDoc(ref(b,'messages','caption'),{body:'yeni'}));
    assert.deepEqual((await assertSucceeds(getDoc(ref(b,'notes')))).data()?.photo_bytes.toUint8Array(),jpg.bytes);
    await assertFails(getDoc(ref(c,'notes')));
    await assertFails(getDoc(ref(unverified,'messages')));
    await assertFails(updateDoc(ref(b,'notes'),{body:'foreign edit'}));
    await assertFails(deleteDoc(ref(b,'notes')));
    await assertFails(setDoc(ref(c,'messages','outsider'),{...text('outsider'),author_id:'c',...fields}));
    await assertFails(setDoc(ref(a,'messages','large'),{...text('large'),...fields,photo_bytes:Bytes.fromUint8Array(new Uint8Array(MAX_PRIVATE_PHOTO_BYTES+1))}));
    await assertFails(setDoc(ref(a,'notes','width'),{...memory('width'),...fields,photo_width:9000}));
    await assertFails(setDoc(ref(a,'messages','partial'),{...text('partial'),photo_bytes:fields.photo_bytes}));
    await assertFails(setDoc(ref(a,'messages','task'),{...text('task'),...fields,kind:'task'}));
    await assertFails(setDoc(ref(a,'messages','two'),{...text('two'),...fields,voice_bytes:Bytes.fromUint8Array(new Uint8Array(20)),voice_seconds:1}));
    await assertSucceeds(updateDoc(ref(a,'notes'),{body:'Legacy editor keeps the photo'}));
    assert.notEqual((await getDoc(ref(b,'notes'))).data()?.photo_bytes,undefined);
    const payload=(kind:'message'|'memory',body:string)=>({reporter_id:'b',pair_id:pid,kind,content_id:'source',
      reason:'privacy',details:'test',reported_content:body,created_at:serverTimestamp()});
    const copied={...fields,voice_bytes:null,voice_seconds:null};
    await assertSucceeds(setDoc(report(b,'plain'),payload('message',PHOTO_PLACEHOLDER)));
    await assertSucceeds(setDoc(report(b,'explicit'),{...payload('message',PHOTO_PLACEHOLDER),reported_media:copied}));
    await assertSucceeds(setDoc(report(b,'memory'),{...payload('memory','Legacy editor keeps the photo'),reported_media:copied}));
    await assertFails(setDoc(report(b,'forged'),{...payload('message',PHOTO_PLACEHOLDER),reported_media:{...copied,photo_width:1}}));
    await assertFails(setDoc(report(a,'self'),{...payload('message',PHOTO_PLACEHOLDER),reporter_id:'a',reported_media:copied}));
    await assertFails(getDoc(report(b,'explicit')));
    await assertFails(updateDoc(ref(a,'notes'),{photo_width:deleteField()}));
    await assertSucceeds(updateDoc(ref(a,'notes'),{photo_width:deleteField(),photo_height:deleteField(),photo_bytes:deleteField()}));
    await assertSucceeds(updateDoc(pair(a),{status:'closed'}));
    await assertFails(getDoc(ref(b,'messages')));
    await assertFails(setDoc(report(b,'closed'),{...payload('message',PHOTO_PLACEHOLDER),reported_media:copied}));
    await assertSucceeds(deleteDoc(ref(a,'messages')));
    await assertSucceeds(deleteDoc(ref(a,'notes')));
    await env.withSecurityRulesDisabled(async ctx=>{
      const admin=ctx.firestore();
      assert.equal((await getDoc(ref(admin,'messages'))).exists(),false);
      assert.equal((await getDoc(report(admin,'plain'))).data()?.reported_media,undefined);
      assert.deepEqual((await getDoc(report(admin,'explicit'))).data()?.reported_media.photo_bytes.toUint8Array(),jpg.bytes);
    });
  } finally { await env.cleanup(); }
});
