import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { Bytes, collection, doc, getDoc, getDocs, setDoc, updateDoc } from 'firebase/firestore';
import { personalStickerPhoto, personalStickerScope } from '../src/lib/personalSticker';

test('Local sticker scopes are deterministic, strict and isolated by both IDs', () => {
  const a = personalStickerScope('test_a', 'ABCDEF113456');
  assert.ok(a);
  assert.notEqual(a, personalStickerScope('test_a','ABCDEF223456'));
  assert.notEqual(a, personalStickerScope('test_b','ABCDEF113456'));
  assert.equal(personalStickerScope('../user','ABCDEF113456'),undefined);
  assert.equal(personalStickerScope('test_a','../../folder'),undefined);
  assert.equal(personalStickerPhoto({ width:448,height:448,bytes:new Uint8Array(24) }),false);
  assert.equal(personalStickerPhoto({ width:449,height:449,bytes:new Uint8Array(24) }),false);
});

test('Personal image stickers use private photo validation and only reach active members', {
  skip: !process.env.FIRESTORE_EMULATOR_HOST, timeout:45000,
}, async () => {
  const env=await initializeTestEnvironment({projectId:'demo-biz-personal-stickers',firestore:{
    rules:await readFile('firebase/firestore.spark.rules','utf8'),
  }});
  const pid='ABCDEF113456',other='ABCDEF223456';
  try {
    const a=env.authenticatedContext('a',{email_verified:true}).firestore();
    const b=env.authenticatedContext('b',{email_verified:true}).firestore();
    const c=env.authenticatedContext('c',{email_verified:true}).firestore();
    const ref=(db:typeof a,id:string)=>doc(db,'sparkPairs',pid,'messages',id);
    await env.withSecurityRulesDisabled(async ctx=>{
      const db=ctx.firestore();
      await setDoc(doc(db,'sparkPairs',pid),{members:['a','b'],status:'active'});
      await setDoc(doc(db,'sparkPairs',other),{members:['c','d'],status:'active'});
      await Promise.all(['a','b','c'].map(u=>setDoc(doc(db,'sparkUsers',u),{pair_id:u==='c'?other:pid})));
    });
    const message=(id:string,extra:Record<string,unknown>={})=>({
      id,author_id:'a',couple_id:pid,kind:'text',body:'Fotoğraf',
      completed_at:null,memory_id:null,created_at:new Date().toISOString(),
      photo_sticker:true,photo_bytes:Bytes.fromUint8Array(new Uint8Array(24)),photo_width:320,photo_height:320,...extra,
    });
    await assertSucceeds(setDoc(ref(a,'private'),message('private')));
    await assertSucceeds(getDoc(ref(b,'private')));
    await assertSucceeds(getDocs(collection(b,'sparkPairs',pid,'messages')));
    await assertFails(getDoc(ref(c,'private')));
    await assertFails(setDoc(ref(c,'outside'),message('outside',{author_id:'c'})));
    await assertFails(setDoc(ref(a,'nonsquare'),message('nonsquare',{photo_height:319})));
    await assertFails(setDoc(ref(a,'oversized'),message('oversized',{photo_height:449,photo_width:449})));
    await assertFails(setDoc(ref(a,'mixed'),message('mixed',{sticker_id:'rex-laugh'})));
    await assertFails(setDoc(ref(a,'blank'),message('blank',{photo_bytes:Bytes.fromUint8Array(new Uint8Array())})));
    await assertFails(updateDoc(ref(b,'private'),{photo_sticker:false}));
    await env.withSecurityRulesDisabled(async ctx=>setDoc(doc(ctx.firestore(),'sparkUsers','b'),{pair_id:other}));
    await assertFails(getDoc(ref(b,'private')));
    await assertFails(setDoc(ref(a,'stale'),message('stale')));
  } finally { await env.cleanup(); }
});
