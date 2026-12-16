import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { Bytes, collection, deleteDoc, doc, getDoc, getDocs, query, setDoc, updateDoc, where } from 'firebase/firestore';
import { MAX_VOICE_BYTES, MAX_VOICE_SECONDS, validVoiceRecording, VOICE_PLACEHOLDER } from '../src/lib/voiceNote';

const clip = (size = 30) => {
  const bytes = new Uint8Array(size);
  bytes.set([102,116,121,112],4);
  return bytes;
};
test('Voice media rejects unsupported headers, oversize payloads, and invalid duration', () => {
  assert.equal(validVoiceRecording(clip(), 1), true);
  assert.equal(validVoiceRecording(clip(MAX_VOICE_BYTES), MAX_VOICE_SECONDS), true);
  for (const size of [16,MAX_VOICE_BYTES + 1]) assert.equal(validVoiceRecording(clip(size), 1), false);
  for (const duration of [0, -1, 1.25, NaN, Infinity, MAX_VOICE_SECONDS+1])
    assert.equal(validVoiceRecording(clip(), duration), false);
  assert.equal(validVoiceRecording(new Uint8Array(300), 3), false);
});

test('Voice messages: private, bounded, legacy-compatible, and deleted with the source message', {
  skip: !process.env.FIRESTORE_EMULATOR_HOST, timeout: 30000,
}, async () => {
  const env = await initializeTestEnvironment({ projectId: 'demo-biz-voice',
    firestore: { rules: await readFile(process.env.BIZBIZE_TASK_RULES_CANDIDATE ?? 'firebase/firestore.spark.rules', 'utf8') } });
  try {
    const pid = 'ABCDEF123456';
    const context = (id: string, verified = true) => env.authenticatedContext(id, { email_verified: verified }).firestore();
    const a = context('alice'), b = context('bob'), c = context('charlie'), unverified = context('alice', false);
    const pair = (db: typeof a) => doc(db,'sparkPairs',pid);
    const ref = (db: typeof a,id: string) => doc(pair(db),'messages',id);
    await env.withSecurityRulesDisabled(async ctx => {
      const db = ctx.firestore();
      await setDoc(pair(db), { status:'active', members:['alice','bob'] });
      await setDoc(doc(db,'sparkUsers','alice'), {pair_id:pid});
      await setDoc(doc(db,'sparkUsers','bob'), {pair_id:pid});
    });
    const text = (id: string) => ({ id, couple_id:pid, author_id:'alice', kind:'text',
      body:'Legacy text', completed_at:null, memory_id:null, created_at:new Date().toISOString() });
    const audio = (id: string, voice_bytes: unknown = Bytes.fromUint8Array(clip()), voice_seconds: unknown = 2) =>
      ({ ...text(id), body:VOICE_PLACEHOLDER, voice_bytes, voice_seconds });
    await assertSucceeds(setDoc(ref(a,'legacy'),text('legacy')));
    await assertSucceeds(setDoc(ref(a,'clip'),{...audio('clip'),reply_to:'legacy'}));
    const partner = (await assertSucceeds(getDoc(ref(b,'clip')))).data()!;
    assert.equal(partner.kind, 'text');
    assert.equal(partner.body, VOICE_PLACEHOLDER);
    assert.deepEqual(partner.voice_bytes.toUint8Array(),clip());
    await assertFails(getDoc(ref(c,'clip')));
    await assertFails(getDoc(ref(unverified,'clip')));
    await assertFails(setDoc(ref(c,'out'),{ ...audio('out'), author_id:'charlie' }));
    await assertFails(setDoc(ref(b,'spoof'),audio('spoof')));
    await assertFails(setDoc(ref(a,'oversize'),audio('oversize',Bytes.fromUint8Array(clip(MAX_VOICE_BYTES+1)))));
    await assertFails(setDoc(ref(a,'bad-duration'),audio('bad-duration',undefined,123)));
    await assertFails(setDoc(ref(a,'bad-type'),audio('bad-type','base64')));
    await assertFails(setDoc(ref(a,'bad-task'),{ ...audio('bad-task'),kind:'task' }));
    await assertFails(setDoc(ref(a,'missing'),{ ...text('missing'),voice_seconds:2 }));
    await assertFails(updateDoc(ref(a,'clip'),{ voice_seconds:5 }));
    await assertFails(deleteDoc(ref(b,'clip')));
    await assertSucceeds(updateDoc(pair(a), { status:'closed' }));
    await assertFails(getDoc(ref(b,'clip')));
    await assertFails(setDoc(ref(a,'closed'),audio('closed')));
    const ownerQuery = query(collection(pair(a),'messages'),where('author_id','==','alice'));
    const own = await assertSucceeds(getDocs(ownerQuery));
    assert.equal(own.size,2);
    await assertSucceeds(deleteDoc(ref(a,'clip')));
    assert.equal((await assertSucceeds(getDocs(ownerQuery))).size,1);
  } finally { await env.cleanup(); }
});
