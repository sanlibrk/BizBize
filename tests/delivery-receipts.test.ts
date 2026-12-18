import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { doc, getDocFromServer, setDoc, updateDoc } from 'firebase/firestore';
import { deliveryStage, shouldConfirmDelivery } from '../src/lib/deliveryPolicy';
import type { Message } from '../src/types';

const pair = 'ABCDEF123456';
const stamp = '2026-12-18T06:47:00.000Z';
const record = (id: string): Message => ({ id, author_id: 'a', couple_id: pair, kind: 'text',
  delivery_v: 1, body: 'Synthetic message', completed_at: null, memory_id: null, created_at: stamp });

test('outgoing ticks distinguish pending, accepted, device and read; not push status', () => {
  const sync = { accepted: true, fresh: true, delivered: false };
  const m = { ...record('x'), sync };
  assert.equal(deliveryStage({...m,sync:undefined}, 'a', false), undefined);
  assert.equal(deliveryStage({...m,sync:{...sync,accepted:false}}, 'a', true), undefined);
  assert.equal(deliveryStage({...m,delivered:true}, 'a', false), 'sent');
  assert.equal(deliveryStage(m, 'a', false), 'sent');
  assert.equal(deliveryStage({...m,sync:{...sync,delivered:true}}, 'a', false), 'delivered');
  assert.equal(deliveryStage(m, 'a', true), 'read');
  assert.equal(deliveryStage(m, 'b', true), undefined);
});
test('only fresh, confirmed partner content can create delivery; no cached message or backfill', () => {
  const sync = { accepted: true, fresh: true, delivered: false };
  const m = { ...record('x'), sync };
  assert.equal(shouldConfirmDelivery(m,pair,'a','b'),true);
  for (const edited of [{...m,sync:{...sync,fresh:false}}, {...m,sync:{...sync,accepted:false}},
    {...m,couple_id:'foreign'}, {...m,delivery_v:undefined}, {...m,delivered:true as const}, {...m,view_once:true as const}]) {
    assert.equal(shouldConfirmDelivery(edited,pair,'a','b'),false);
  }
  assert.equal(shouldConfirmDelivery(m,pair,'a','a'),false);
});
test('only the linked recipient can confirm delivery; read history validates each ID and resets on opt-out', {
  skip: !process.env.FIRESTORE_EMULATOR_HOST, timeout:60_000,
}, async () => {
  const env = await initializeTestEnvironment({ projectId:'demo-biz-delivery',
    firestore:{ rules:await readFile('firebase/firestore.spark.rules','utf8') } });
  try {
    const a = env.authenticatedContext('a',{email_verified:true}).firestore();
    const b = env.authenticatedContext('b',{email_verified:true}).firestore();
    const c = env.authenticatedContext('c',{email_verified:true}).firestore();
    const msg = (db: typeof a, id: string) => doc(db,'sparkPairs',pair,'messages',id);
    const receipt = (db: typeof a) => doc(db,'sparkPairs',pair,'receipts','b');
    const pref = {enabled:true, message_id:null, created_at:null};
    await env.withSecurityRulesDisabled(async ctx => {
      const db = ctx.firestore();
      await setDoc(doc(db,'sparkPairs',pair),{status:'active',members:['a','b']});
      await Promise.all(['a','b'].map(uid => setDoc(doc(db,'sparkUsers',uid),{pair_id:pair})));
    });
    for (const id of ['x','y','z']) await assertSucceeds(setDoc(msg(a,id), record(id)));
    await assertFails(setDoc(msg(a,'fake'), {...record('fake'), delivered:true}));
    await assertFails(updateDoc(msg(a,'x'),{delivered:true}));
    await assertFails(updateDoc(msg(c,'x'),{delivered:true}));
    await assertFails(updateDoc(msg(b,'x'),{delivered:true, body:'Altered'}));
    await assertSucceeds(updateDoc(msg(b,'x'),{delivered:true})); // no read opt-in needed
    assert.equal((await getDocFromServer(msg(a,'x'))).data()?.delivered,true);
    await assertSucceeds(setDoc(receipt(b),pref));
    const read = (id:string, history:string[]) => ({message_id:id, created_at:stamp, read_history:history});
    await assertFails(updateDoc(receipt(b),read('x',['x','y'])));
    await assertSucceeds(updateDoc(receipt(b),read('x',['x'])));
    await assertSucceeds(updateDoc(receipt(b),read('y',['x','y'])));
    assert.deepEqual((await getDocFromServer(receipt(a))).data()?.read_history, ['x','y']);
    await assertSucceeds(setDoc(receipt(b),{...pref,enabled:false}));
    assert.equal((await getDocFromServer(receipt(a))).data()?.read_history,undefined);
    await assertFails(updateDoc(receipt(b),read('z',['z'])));
    await env.withSecurityRulesDisabled(async ctx =>
      await setDoc(doc(ctx.firestore(),'sparkBlocks','b','accounts','a'),{}));
    await assertFails(updateDoc(msg(b,'z'),{delivered:true}));
  } finally { await env.cleanup(); }
});
