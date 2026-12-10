import test from 'node:test';
import assert from 'node:assert/strict';
import { makeFirestoreChatPushStore } from '../services/chat-push/firestore-store.mjs';
import { makeChatPushSender } from '../services/chat-push/sender.mjs';
const now = 1_800_000_000_000;
const pairId = 'ABCDEF123456';
const recordId = n => '01234567-89ab-4cde-8f01-' + String(n).padStart(12, '0');
const pairingPath = 'sparkPairs/' + pairId;
const pushState = 'sparkPushInternal/reservations';
const stamp = ms => ({toMillis: () => ms});
function setup() {
  const rows = new Map();
  const sends = [];
  let work = Promise.resolve(), seq = 0;
  const put = (path, value, create = now - 500) => rows.set(path, { value, create, seq: ++seq });
  const doc = path => ({ path, collection: key => ({ doc: id => doc(path + '/' + key + '/' + id) }) });
  const snap = ref => {
    const row = rows.get(ref.path);
    return { ref, exists: !!row, data: () => row?.value, createTime: stamp(row?.create),
      updateTime: row && { seconds: 1, nanoseconds: row.seq } };
  };
  const db = {
    doc,
    collection: name => ({where: (_field,_condition,value) => ({limit: count => ({name, value, count})})}),
    runTransaction: async fn => {
      const next = work.then(async () => {
        const writes = [];
        const result = await fn({ getAll: async (...refs) => refs.map(snap), get: async ref => ref.name ? {docs: Array.from(rows, ([path, item]) => [path,item])
          .filter(([path,item]) => path.startsWith(ref.name + '/') && item.value.token === ref.value)
          .slice(0,ref.count).map(([path]) => snap(doc(path)))} : snap(ref),
          set: (ref, value) => writes.push([ref.path, value]) });
        writes.forEach(([path,value]) => put(path,value));
        return result;
      });
      work = next.catch(() => {});
      return next;
    },
  };
  put(pairingPath, {status:'active', members:['user1','user2']});
  put('sparkUsers/user1', {pair_id:pairId});
  put('sparkUsers/user2', {pair_id:pairId});
  put('sparkPushDevices/user2', {owner:'user2', pair_id:pairId, token:'ExpoPushToken[test_123456789]', platform:'ios', optIn:true,
    sessionActive:true, optedInAt:stamp(now - 5_000), expiresAt:stamp(now + 60_000), language:'en'});
  const add = (n, create = now - 500) => {
    const messageId = recordId(n);
    put(pairingPath + '/messages/' + messageId, {id:messageId, author_id:'user1', couple_id:pairId,
      kind:'text', body:'PRIVATE', created_at:'untrusted'}, create);
    return {pairId, messageId};
  };
  const disabled = new Set();
  const auth = {getUsers: async ids => ({users: ids.map(({uid}) => ({uid, disabled: disabled.has(uid), emailVerified:true}))})};
  const store = makeFirestoreChatPushStore(db, auth);
  const send = makeChatPushSender({store, clock:() => now, transport:{send: async x => sends.push(x)}});
  return {put, add, store, send, sends, rows, disabled};
}
test('Firestore source uses committed document metadata, never forwards message text, and atomically dedupes', async () => {
  const f = setup(), event = f.add(1);
  const canonical = await f.store.readCanonical(event);
  assert.equal(canonical.message.committedAtMs, now - 500);
  assert.equal(Object.hasOwn(canonical.message, 'body'), false);
  assert.deepEqual((await Promise.all([f.send(event), f.send(event)])).sort(), ['accepted-by-transport','skipped']);
  assert.equal(f.rows.get(pushState).value.dayTotal,1);
  assert.equal(f.sends.length,1);
});
test('actual adapter refuses expired history and both directions of blocked relationship', async () => {
  const f = setup();
  assert.equal(await f.send(f.add(1, now - 91_000)), 'skipped');
  f.put('sparkBlocks/user1/accounts/user2', {});
  assert.equal(await f.send(f.add(2)), 'skipped');
  f.rows.delete('sparkBlocks/user1/accounts/user2');
  f.put('sparkBlocks/user2/accounts/user1', {});
  assert.equal(await f.send(f.add(3)), 'skipped');
});
test('device revoke after canonical read causes transaction veto', async () => {
  const f = setup(), event = f.add(1);
  const guarded = {...f.store, readCanonical: async e => {
    const result = await f.store.readCanonical(e);
    f.put('sparkPushDevices/user2', {...f.rows.get('sparkPushDevices/user2').value, sessionActive:false});
    return result;
  }};
  const send = makeChatPushSender({store:guarded, clock:() => now, transport:{send:async () => assert.fail()}});
  assert.equal(await send(event),'skipped');
});
test('recipient burst and daily acceptance budget fail closed without impacting the message', async () => {
  const f = setup();
  assert.equal(await f.send(f.add(1)),'accepted-by-transport');
  assert.equal(await f.send(f.add(2)),'skipped');
  f.put(pushState,{day:new Date(now).toISOString().slice(0,10),dayTotal:250,recent:[]});
  const e = f.add(3);
  assert.equal(await f.send(e),'skipped');
  assert.equal(f.rows.has(pairingPath + '/messages/' + e.messageId),true);
});

test('retained profiles of disabled Auth accounts do not cause delivery', async () => {
  const f = setup();
  f.disabled.add('user2');
  assert.equal(await f.send(f.add(1)), 'skipped');
  assert.equal(f.sends.length, 0);
});

test('duplicate device token is suppressed rather than risking a wrong-account alert', async () => {
  const f = setup();
  const original = f.rows.get('sparkPushDevices/user2').value;
  f.put('sparkPushDevices/another', {...original, owner:'another'});
  assert.equal(await f.send(f.add(1)), 'skipped');
  assert.equal(f.sends.length,0);
});
