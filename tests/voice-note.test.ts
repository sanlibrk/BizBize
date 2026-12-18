import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { Bytes, collection, deleteDoc, deleteField, doc, getDoc, getDocs, query, serverTimestamp, setDoc, updateDoc, where } from 'firebase/firestore';
import { MAX_VOICE_BYTES, MAX_VOICE_SECONDS, validVoiceRecording, voiceAudioMode, voiceTimeLabel, voiceProgress, VOICE_PLACEHOLDER } from '../src/lib/voiceNote';

const clip = (size = 30) => {
  const bytes = new Uint8Array(size);
  bytes.set([102,116,121,112],4);
  return bytes;
};
test('iOS keeps recording, manual playback and idle in separate valid modes', () => {
  const capture = voiceAudioMode(true);
  // Expo Audio iOS 58.0.12 AudioUtils.validateAudioMode throws on recording + silent=false.
  assert.equal(capture.allowsRecording, true);
  assert.equal(capture.playsInSilentMode, true);
  assert.equal(capture.allowsBackgroundRecording, false);
  assert.equal(capture.shouldPlayInBackground, false);
  assert.deepEqual(voiceAudioMode(false), { ...capture, allowsRecording: false, playsInSilentMode: false });
  assert.deepEqual(voiceAudioMode(false, true), { ...capture, allowsRecording: false });
});

test('Voice media rejects unsupported headers, oversize payloads, and invalid duration', () => {
  assert.equal(validVoiceRecording(clip(), 1), true);
  assert.equal(validVoiceRecording(clip(MAX_VOICE_BYTES), MAX_VOICE_SECONDS), true);
  for (const size of [16,MAX_VOICE_BYTES + 1]) assert.equal(validVoiceRecording(clip(size), 1), false);
  for (const duration of [0, -1, 1.25, NaN, Infinity, MAX_VOICE_SECONDS+1])
    assert.equal(validVoiceRecording(clip(), duration), false);
  assert.equal(validVoiceRecording(new Uint8Array(300), 3), false);
});

test('Voice timeline reports bounded progress and formats elapsed and recorded time', () => {
  assert.deepEqual([0, 1, 5.9, 65, -2, Infinity].map(voiceTimeLabel),
    ['0:00', '0:01', '0:05', '1:05', '0:00', '0:00']);
  assert.equal(voiceProgress(4, 8), .5);
  assert.equal(voiceProgress(12, 8), 1);
  for (const [position, duration] of [[-1, 8], [1, 0], [NaN, 5], [1, Infinity]])
    assert.equal(voiceProgress(position, duration), 0);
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
    await assertSucceeds(setDoc(ref(a,'clip'),{...audio('clip'),reply_to:'legacy',server_created_at:serverTimestamp()}));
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
test('Memory voice: author-only mutation, peer playback, legacy text preservation and explicit removal', {
  skip: !process.env.FIRESTORE_EMULATOR_HOST, timeout: 30000,
}, async () => {
  const env = await initializeTestEnvironment({ projectId:'demo-biz-memory-voice',
    firestore:{ rules:await readFile(process.env.BIZBIZE_TASK_RULES_CANDIDATE ?? 'firebase/firestore.spark.rules','utf8') } });
  try {
    const pid = 'AABBCC123456';
    const account = (uid: string) => env.authenticatedContext(uid,{email_verified:true}).firestore();
    const a = account('alice'), b = account('bob'), c = account('charlie');
    const pair = (db:typeof a) => doc(db,'sparkPairs',pid);
    const note = (db:typeof a,id = 'clip') => doc(pair(db),'notes',id);
    await env.withSecurityRulesDisabled(async ctx => {
      const db = ctx.firestore();
      await setDoc(pair(db),{status:'active',members:['alice','bob']});
      await setDoc(doc(db,'sparkUsers','alice'),{pair_id:pid});
      await setDoc(doc(db,'sparkUsers','bob'),{pair_id:pid});
    });
    const legacy = (id: string) => ({id,author_id:'alice',body:'Sesli anı',day:'2026-12-16',
      created_at:new Date().toISOString(),updated_at:new Date().toISOString()});
    const payload = { voice_bytes:Bytes.fromUint8Array(clip()), voice_seconds:2 };
    await assertSucceeds(setDoc(note(a),{...legacy('clip'),...payload}));
    const received = (await assertSucceeds(getDoc(note(b)))).data()!;
    assert.deepEqual(received.voice_bytes.toUint8Array(),clip());
    await assertFails(getDoc(note(c)));
    await assertFails(updateDoc(note(b),{ voice_seconds:1 }));
    await assertFails(deleteDoc(note(b)));
    await assertFails(setDoc(note(a,'oversize'),{...legacy('oversize'),...payload,voice_bytes:Bytes.fromUint8Array(clip(MAX_VOICE_BYTES+1))}));
    await assertFails(setDoc(note(a,'missing'),{...legacy('missing'),voice_seconds:1}));
    await assertFails(setDoc(note(a,'duration'),{...legacy('duration'),...payload,voice_seconds:16}));
    await assertFails(setDoc(note(a,'badbytes'),{...legacy('badbytes'),...payload,voice_bytes:'base64'}));
    await assertFails(setDoc(note(a,'task-spoof'),{...legacy('task-spoof'),...payload,source_task_id:'spoof'}));
    await assertSucceeds(updateDoc(note(a),{body:'Legacy app edited only the text',updated_at:new Date().toISOString()}));
    assert.equal((await getDoc(note(b))).data()?.voice_seconds,2);
    await assertFails(updateDoc(note(a),{voice_seconds:deleteField()}));
    await assertSucceeds(updateDoc(note(a),{voice_seconds:deleteField(),voice_bytes:deleteField()}));
    assert.equal((await getDoc(note(b))).data()?.voice_bytes,undefined);
    await assertSucceeds(updateDoc(note(a),{...payload,voice_seconds:4}));
    assert.equal((await getDoc(note(b))).data()?.voice_seconds,4);
    await assertSucceeds(updateDoc(pair(a),{status:'closed'}));
    await assertFails(getDoc(note(b)));
    await assertFails(updateDoc(note(a),{voice_seconds:3}));
    await assertSucceeds(deleteDoc(note(a)));
    assert.equal((await assertSucceeds(getDocs(query(collection(pair(a),'notes'),where('author_id','==','alice'))))).size,0);
  } finally { await env.cleanup(); }
});
