import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { doc, getDocFromServer, setDoc, updateDoc, deleteDoc } from 'firebase/firestore';
import { chooseVisibleIncoming } from '../src/lib/receiptPolicy';
import type { Message } from '../src/types';

const data = (id: string, author: string, kind: Message['kind'] = 'text'): Message => ({
  id, author_id: author, couple_id: 'ABCDEF123456', kind, body: 'Synthetic message',
  created_at: '2026-12-16T15:06:00.000Z', completed_at: null, memory_id: null,
});
test('receipt picks only a visible incoming text message; gaps, tasks and own bubbles are never inferred', () => {
  const items = [data('old','b'), data('visible','b'), data('own','a'),
    data('task','b','task'), data('skipped','b')];
  const bounds = new Map([['old',{y:10,height:60}],['visible',{y:120,height:60}],['own',{y:160,height:60}],
    ['task',{y:180,height:40}],['skipped',{y:210,height:100}]]);
  assert.equal(chooseVisibleIncoming(items,'a',undefined,bounds), undefined);
  assert.equal(chooseVisibleIncoming(items,'a',{y:110,height:125},bounds)?.id, 'visible');
  assert.equal(chooseVisibleIncoming(items,'a',{y:125,height:40},bounds), undefined);
  assert.equal(chooseVisibleIncoming(items,'a',{y:201,height:100},bounds)?.id, 'skipped');
  assert.equal(chooseVisibleIncoming(items,'a',{y:401,height:100},bounds), undefined);
});
test('a fully visible bubble flush with the top edge can be read, but a clipped leading edge cannot', () => {
  const incoming = [data('edge','b')];
  const bounds = new Map([['edge', {y:0, height:48}]]);
  assert.equal(chooseVisibleIncoming(incoming, 'a', {y:0,height:80}, bounds)?.id, 'edge');
  assert.equal(chooseVisibleIncoming(incoming, 'a', {y:1,height:80}, bounds), undefined);
});
test('one receipt is accessible only to the current pair and confirms exactly a partner message', {
  skip: !process.env.FIRESTORE_EMULATOR_HOST, timeout: 60_000,
}, async () => {
  const env = await initializeTestEnvironment({projectId:'demo-biz-receipt',
    firestore:{rules:await readFile('firebase/firestore.spark.rules','utf8')}});
  try {
    const a = env.authenticatedContext('a',{email_verified:true}).firestore();
    const b = env.authenticatedContext('b',{email_verified:true}).firestore();
    const c = env.authenticatedContext('c',{email_verified:true}).firestore();
    const pair = 'ABCDEF123456';
    const at = (db: typeof a, uid = 'a') => doc(db,'sparkPairs',pair,'receipts',uid);
    const incoming = data('b-message','b');
    const on = {enabled:true,message_id:null,created_at:null};
    const receipt = {message_id:incoming.id,created_at:incoming.created_at};
    await env.withSecurityRulesDisabled(async ctx => {
      const d = ctx.firestore();
      await Promise.all([setDoc(doc(d,'sparkPairs',pair),{status:'active',members:['a','b']}),
        ...['a','b'].map(uid => setDoc(doc(d,'sparkUsers',uid),{pair_id:pair})),
        ...[incoming,data('a-message','a'),data('task','b','task')].map(m=>setDoc(doc(d,'sparkPairs',pair,'messages',m.id),m))]);
    });
    await assertFails(setDoc(at(a),{...on,...receipt})); // can't write a receipt before opting in
    await assertSucceeds(setDoc(at(a),on));
    await assertFails(updateDoc(at(b),receipt));
    await assertFails(updateDoc(at(a),{...receipt,message_id:'a-message'}));
    await assertFails(updateDoc(at(a),{...receipt,message_id:'task'}));
    await assertFails(updateDoc(at(a),{...receipt,message_id:'missing'}));
    await assertFails(updateDoc(at(a),{...receipt,created_at:'2026-12-16T15:01:00.000Z'}));
    await assertSucceeds(updateDoc(at(a),receipt));
    assert.equal((await assertSucceeds(getDocFromServer(at(b)))).data()?.message_id,incoming.id);
    await assertFails(getDocFromServer(at(c)));
    await assertFails(updateDoc(at(a),{enabled:false}));
    await assertSucceeds(setDoc(at(a),{...on,enabled:false}));
    assert.equal((await assertSucceeds(getDocFromServer(at(b)))).data()?.message_id,null);
    await assertFails(updateDoc(at(a),receipt));
    await assertSucceeds(updateDoc(doc(b,'sparkPairs',pair),{status:'closed'}));
    await assertFails(getDocFromServer(at(b)));
    await assertSucceeds(deleteDoc(at(a)));
  } finally { await env.cleanup(); }
});
