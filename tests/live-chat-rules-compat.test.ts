import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { Bytes, collection, doc, getDoc, getDocs, limit, orderBy, query, serverTimestamp, setDoc, writeBatch } from 'firebase/firestore';

const before = process.env.BIZBIZE_LIVE_RULES_SNAPSHOT;
const after = process.env.BIZBIZE_TASK_RULES_CANDIDATE;
const baselineSupportsStickers = process.env.BIZBIZE_BASELINE_SUPPORTS_STICKERS === '1';
const ready = !!(before && after && process.env.FIRESTORE_EMULATOR_HOST);

test('reviewed production fixtures preserve legacy chat, sticker rollout and relay isolation', {
  skip: !ready, timeout: 40000,
}, async () => {
  for (const [name, rules, updated] of [['before', before!, baselineSupportsStickers], ['after', after!, true]] as const) {
    const env = await initializeTestEnvironment({
      projectId: 'demo-biz-live-' + name, firestore: { rules:await readFile(rules,'utf8') },
    });
    try {
      const pid='ABCDEF123456', id='12345678-abcd-4abc-9abc-123456789012';
      const a=env.authenticatedContext('alice',{email_verified:true}).firestore();
      const b=env.authenticatedContext('bob',{email_verified:true}).firestore();
      const r=env.authenticatedContext('fixtureRelay').firestore();
      const outside=env.authenticatedContext('outside',{email_verified:true}).firestore();
      const row=(db:typeof a)=>doc(db,'sparkPairs',pid,'messages',id);
      const queue=(db:typeof a)=>doc(db,'pushReleaseQueue',id);
      await env.withSecurityRulesDisabled(async ctx=>{
        const db=ctx.firestore();
        await setDoc(doc(db,'sparkPairs',pid),{members:['alice','bob'],status:'active'});
        for(const uid of ['alice','bob']) await setDoc(doc(db,'sparkUsers',uid),{pair_id:pid});
        await setDoc(doc(db,'pushReleaseControl','relay'),{uid:'fixtureRelay',enabled:true,pilotPair:pid});
      });
      const message={id,author_id:'alice',couple_id:pid,kind:'text',body:'Rex',sticker_id:'rt-333',
        completed_at:null,memory_id:null,created_at:new Date().toISOString(),delivery_v:1,server_created_at:serverTimestamp()};
      const plainId='ordinary-text';
      const plainRef=doc(a,'sparkPairs',pid,'messages',plainId);
      const { sticker_id: _sticker, delivery_v: _delivery, server_created_at: _sentAt, ...legacy } = message;
      await assertSucceeds(setDoc(plainRef,{...legacy,id:plainId,body:'Merhaba'}));
      if(!updated) {await assertFails(setDoc(row(a),message)); continue;}
      const directId='direct-stock-sticker';
      const direct=(db: typeof a)=>doc(db,'sparkPairs',pid,'messages',directId);
      await assertSucceeds(setDoc(direct(b),{...message,id:directId,author_id:'bob',sticker_id:'rt-01',reply_to:plainId}));
      assert.equal((await assertSucceeds(getDoc(direct(a)))).data()?.sticker_id,'rt-01');
      const batch=writeBatch(a);
      batch.set(row(a),{...message,push_queued_at:serverTimestamp()});
      batch.set(queue(a),{pair_id:pid,sender:'alice',recipient:'bob',queued_at:serverTimestamp()});
      await assertSucceeds(batch.commit());
      assert.equal((await assertSucceeds(getDoc(row(b)))).data()?.sticker_id,'rt-333');
      assert.equal((await assertSucceeds(getDoc(queue(r)))).data()?.recipient,'bob');
      const inbox = await assertSucceeds(getDocs(query(collection(b,'sparkPairs',pid,'messages'),
        orderBy('created_at','desc'),limit(25))));
      assert.ok(inbox.docs.some(message=>message.id===id && message.data().sticker_id==='rt-333'));
      const customId='personal-photo-sticker';
      const personal=(db: typeof a)=>doc(db,'sparkPairs',pid,'messages',customId);
      await assertSucceeds(setDoc(personal(a),{...legacy,id:customId,body:'Fotoğraf',photo_sticker:true,
        photo_bytes:Bytes.fromUint8Array(new Uint8Array(32).fill(1)),photo_width:320,photo_height:320}));
      assert.equal((await assertSucceeds(getDoc(personal(b)))).data()?.photo_sticker,true);
      await assertFails(getDoc(personal(outside)));
      await assertFails(getDoc(row(r)));
      await assertFails(getDoc(row(outside)));
      await assertFails(getDoc(queue(outside)));
    } finally { await env.cleanup(); }
  }
});
