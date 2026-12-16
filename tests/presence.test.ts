import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { collection, deleteDoc, doc, getDocFromServer, getDocsFromServer, serverTimestamp, setDoc, Timestamp, updateDoc, writeBatch } from 'firebase/firestore';
import { presenceLabel, PRESENCE_LEASE_MS, typingActive, TYPING_EXPIRY_MS } from '../src/lib/presencePolicy';

test('presence UI respects both opt-ins and expires foreground activity', () => {
  const then = 1_700_000_000_000;
  const online = { online_enabled: true, last_seen_enabled: false, signalMs: then };
  assert.deepEqual(presenceLabel(online, then + PRESENCE_LEASE_MS - 1), { kind: 'online' });
  assert.equal(presenceLabel(online, then + PRESENCE_LEASE_MS), null);
  assert.deepEqual(presenceLabel({ ...online, online_enabled: false, last_seen_enabled: true }, then + 10),
    { kind: 'lastSeen', at: then });
  assert.equal(presenceLabel({ ...online, online_enabled: false }, then + 10), null);
  assert.equal(presenceLabel({ ...online, signalMs: null }, then + 10), null);
  assert.equal(presenceLabel(online, then - 16_000), null);
});
test('typing expires without a stop packet and rejects stale/future status', () => {
  const then = 1_700_000_000_000;
  assert.equal(typingActive(then, then + TYPING_EXPIRY_MS - 1), true);
  assert.equal(typingActive(then, then + TYPING_EXPIRY_MS), false);
  assert.equal(typingActive(null, then), false);
  assert.equal(typingActive(then, then - 3_000), false);
});

test('Spark rules enforce pair scope, UID ownership, timestamp, quota and close revocation', {
  skip: !process.env.FIRESTORE_EMULATOR_HOST, timeout: 60_000,
}, async () => {
  const env = await initializeTestEnvironment({ projectId: 'demo-biz-presence',
    firestore: { rules: await readFile('firebase/firestore.spark.rules', 'utf8') } });
  try {
    const pair = 'ABCDEF123456', pending = 'ABABAB123456', otherPair = 'AAAABB123456';
    const a = env.authenticatedContext('alice', { email_verified: true }).firestore();
    const aTablet = env.authenticatedContext('alice', { email_verified: true }).firestore();
    const b = env.authenticatedContext('bob', { email_verified: true }).firestore();
    const c = env.authenticatedContext('carol', { email_verified: true }).firestore();
    const u = env.authenticatedContext('bob', { email_verified: false }).firestore();
    const guest = env.unauthenticatedContext().firestore();
    const options = { pair_id: pair, online_enabled: true, last_seen_enabled: false, signal_at: null };
    const at = (db: typeof a, uid = 'alice', p = pair) => doc(db, 'sparkPairs', p, 'presence', uid);
    const typing = (db: typeof a, uid = 'alice', p = pair) => doc(db, 'sparkPairs', p, 'typing', uid);
    const room = (db: typeof a, p: string) => doc(db, 'sparkPairs', p);
    const signal = { session_id: '123e4567-e89b-42d3-a456-426614174000', signal_at: serverTimestamp() };
    await env.withSecurityRulesDisabled(async ctx => {
      const d = ctx.firestore();
      await Promise.all([
        setDoc(room(d,pair),{status:'active',members:['alice','bob']}),
        setDoc(room(d,pending),{status:'pending',members:['carol']}),
        setDoc(room(d,otherPair),{status:'closed',members:['bob','carol']}),
        setDoc(doc(d,'sparkUsers','alice'),{pair_id:pair}),
        setDoc(doc(d,'sparkUsers','bob'),{pair_id:pair}),
        setDoc(doc(d,'sparkUsers','carol'),{pair_id:pending}),
      ]);
    });
    assert.equal((await assertSucceeds(getDocFromServer(at(b)))).exists(), false);
    await assertFails(getDocFromServer(at(c)));
    await assertFails(getDocFromServer(at(guest)));
    await assertFails(getDocFromServer(at(u)));
    await assertFails(getDocsFromServer(collection(b, 'sparkPairs', pair, 'presence')));
    await assertFails(setDoc(at(b),options));
    await assertFails(setDoc(at(c,'carol',pending),{...options,pair_id:pending}));
    await assertFails(setDoc(at(a),{...options,signal_at:serverTimestamp()}));
    await assertSucceeds(setDoc(at(a),options));
    await assertFails(updateDoc(at(a),{signal_at:Timestamp.fromMillis(Date.now())}));
    await assertSucceeds(updateDoc(at(a),{signal_at:serverTimestamp()}));
    assert.equal((await getDocFromServer(at(b))).data()?.last_seen_enabled,false);
    await assertFails(updateDoc(at(aTablet),{signal_at:serverTimestamp()}));
    await assertFails(updateDoc(at(a),{last_seen_enabled:true}));
    await assertSucceeds(updateDoc(at(a),{online_enabled:false,last_seen_enabled:true,signal_at:null}));
    await assertSucceeds(updateDoc(at(aTablet),{signal_at:serverTimestamp()}));
    const prefs = (await getDocFromServer(at(b))).data();
    assert.equal(prefs?.online_enabled,false);
    assert.equal(prefs?.last_seen_enabled,true);
    await env.withSecurityRulesDisabled(async ctx => {
      await updateDoc(at(ctx.firestore()),{signal_at:Timestamp.fromMillis(Date.now()-200_000)});
    });
    await assertSucceeds(getDocFromServer(at(b))); // Explicit last seen consent allows old values.
    await assertSucceeds(updateDoc(at(a),{last_seen_enabled:false,online_enabled:true,signal_at:null}));
    await env.withSecurityRulesDisabled(async ctx => {
      await updateDoc(at(ctx.firestore()),{signal_at:Timestamp.fromMillis(Date.now()-200_000)});
      await setDoc(typing(ctx.firestore()),{session_id:signal.session_id,signal_at:Timestamp.fromMillis(Date.now()-15_000)});
    });
    await assertFails(getDocFromServer(at(b))); // Online only must not share an old timestamp.
    await assertFails(getDocFromServer(typing(b))); // Rejoining does not reveal past typing time.
    await assertSucceeds(updateDoc(at(aTablet),{signal_at:serverTimestamp()})); // owner can refresh the expired lease
    await assertSucceeds(getDocFromServer(at(b)));
    await assertSucceeds(setDoc(typing(aTablet),signal));
    await assertSucceeds(getDocFromServer(typing(b)));
    await assertSucceeds(deleteDoc(typing(a)));    await assertSucceeds(updateDoc(at(a),{online_enabled:false,signal_at:null}));
    await assertFails(updateDoc(at(a),{signal_at:serverTimestamp()}));
    await assertFails(setDoc(typing(a),{...signal,text:'private draft'}));
    await assertFails(setDoc(typing(a,'bob'),signal));
    await assertSucceeds(setDoc(typing(a),signal));
    await assertSucceeds(getDocFromServer(typing(b)));
    await assertFails(getDocFromServer(typing(c)));
    await assertFails(getDocsFromServer(collection(b,'sparkPairs',pair,'typing')));
    await assertFails(setDoc(typing(aTablet),{...signal,session_id:'223e4567-e89b-42d3-a456-426614174000'}));
    await assertSucceeds(deleteDoc(typing(a)));
    await assertSucceeds(setDoc(typing(a),signal));
    const block = writeBatch(b);
    block.update(room(b,pair),{status:'closed'});
    block.set(doc(b,'sparkBlocks','bob','accounts','alice'), {pair_id:pair,created_at:serverTimestamp()});
    await assertSucceeds(block.commit());
    await assertFails(getDocFromServer(at(b)));
    await assertFails(getDocFromServer(typing(b)));
    await assertFails(updateDoc(at(a),{online_enabled:true,signal_at:null}));
    await assertSucceeds(deleteDoc(at(a)));
    await assertSucceeds(deleteDoc(typing(a)));
  } finally { await env.cleanup(); }
});
