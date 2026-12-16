import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { collection, deleteDoc, doc, getDoc, getDocs, serverTimestamp, setDoc, Timestamp, writeBatch, query, where, orderBy, limit, updateDoc } from 'firebase/firestore';

test('Spark verified pair: four accounts, private notes and location controls', {
  skip: !process.env.FIRESTORE_EMULATOR_HOST, timeout: 90000,
}, async () => {
  const env = await initializeTestEnvironment({ projectId: 'demo-biz-spark',
    firestore: { rules: await readFile(process.env.BIZBIZE_TASK_RULES_CANDIDATE ?? 'firebase/firestore.spark.rules', 'utf8') } });
  try {
    const dbA = env.authenticatedContext('alice', { email_verified: true }).firestore();
    const dbB = env.authenticatedContext('bob', { email_verified: true }).firestore();
    const dbC = env.authenticatedContext('charlie', { email_verified: true }).firestore();
    const dbUnverified = env.authenticatedContext('unverified', { email_verified: false }).firestore();
    const old = '123456ABCDEF', pid = 'ABCDEF123456';
    const p = (db: typeof dbA, pair = pid) => doc(db, 'sparkPairs', pair);
    async function inviteAsAlice(pair: string, previous?: string) {
      const batch = writeBatch(dbA);
      if (previous) batch.update(p(dbA, previous), { status: 'closed' });
      batch.set(p(dbA, pair), { members:['alice'], status:'pending', created_at:serverTimestamp(), expires_at:Timestamp.fromMillis(Date.now() + 3600000) });
      batch.set(doc(dbA,'sparkUsers','alice'), { pair_id:pair });
      await assertSucceeds(batch.commit());
    }
    await inviteAsAlice(old);
    await inviteAsAlice(pid, old);
    await assertFails(getDocs(collection(dbC, 'sparkPairs')));
    await assertFails(getDoc(p(dbC, old)));
    await assertFails(getDoc(p(dbUnverified)));
    await assertSucceeds(getDoc(p(dbB)));
    const bobCode = 'BABABA123456';
    const bobInvite = p(dbB, bobCode);
    const bobProfile = doc(dbB,'sparkUsers','bob');
    const createBobInvite = writeBatch(dbB);
    createBobInvite.set(bobInvite, { members:['bob'], status:'pending', created_at:serverTimestamp(), expires_at:Timestamp.fromMillis(Date.now() + 3600000) });
    createBobInvite.set(bobProfile, { pair_id:bobCode });
    await assertSucceeds(createBobInvite.commit());
    const reject = writeBatch(dbB);
    reject.update(bobInvite, { status:'closed' });
    reject.update(p(dbB, old), { members:['alice','bob'], status:'active' });
    reject.set(bobProfile, { pair_id:old });
    await assertFails(reject.commit());
    assert.equal((await getDoc(bobInvite)).data()?.status, 'pending');
    const join = writeBatch(dbB);
    join.update(bobInvite, { status:'closed' });
    join.update(p(dbB), { members:['alice','bob'], status:'active' });
    join.set(doc(dbB,'sparkUsers','bob'), { pair_id:pid });
    await assertSucceeds(join.commit());
    assert.equal((await getDoc(bobInvite)).data()?.status, 'closed');
    assert.equal((await getDoc(bobProfile)).data()?.pair_id, pid);
    await assertFails(getDoc(p(dbC)));
    await assertFails(setDoc(doc(dbC,'sparkUsers','charlie'), { pair_id:pid }));
    const replyMessage = (id: string, extra = {}) => ({
      id, couple_id: pid, author_id: 'alice', kind: 'text', body: 'Reply fixture',
      completed_at: null, memory_id: null, created_at: new Date().toISOString(), ...extra,
    });
    const messageAt = (db: typeof dbA, id: string) => doc(p(db),'messages',id);
    await env.withSecurityRulesDisabled(async c => {
      await setDoc(doc(c.firestore(),'sparkPairs',old,'messages','other-pair'),{body:'Unrelated text'});
    });
    await assertSucceeds(setDoc(messageAt(dbA,'quote-source'),replyMessage('quote-source')));
    await assertSucceeds(setDoc(messageAt(dbA,'quote-response'),replyMessage('quote-response',{reply_to:'quote-source'})));
    assert.equal((await assertSucceeds(getDoc(messageAt(dbB,'quote-response')))).data()?.reply_to,'quote-source');
    await assertFails(getDoc(messageAt(dbC,'quote-response')));
    await assertFails(setDoc(messageAt(dbA,'quote-self'),replyMessage('quote-self',{reply_to:'quote-self'})));
    await assertFails(setDoc(messageAt(dbA,'quote-other'),replyMessage('quote-other',{reply_to:'other-pair'})));
    await assertFails(setDoc(messageAt(dbA,'quote-slash'),replyMessage('quote-slash',{reply_to:'x/y'})));
    await assertFails(setDoc(messageAt(dbA,'quote-task'),replyMessage('quote-task',{kind:'task',reply_to:'quote-source'})));
    await assertFails(updateDoc(messageAt(dbA,'quote-response'),{reply_to:'quote-other'}));

    const location = doc(p(dbA),'locations','alice'), consent = doc(p(dbA),'consents','alice');
    const version = '12345678-1234-1234-1234-123456789012';
    const timestamp = '2026-12-07T01:25:40.000Z';
    const fix = { user_id:'alice', couple_id:pid, latitude:41.2, longitude:29.01, accuracy:15, captured_at:timestamp, updated_at:timestamp, sharing:true, version };
    await assertFails(setDoc(location,fix));
    await assertSucceeds(setDoc(consent, { enabled:true, version }));
    await assertSucceeds(setDoc(location,fix));
    await assertSucceeds(getDoc(doc(p(dbB),'locations','alice')));
    await assertFails(getDoc(doc(p(dbC),'locations','alice')));
    await assertFails(setDoc(consent, { enabled:false, version }));
    const revoke = writeBatch(dbA); revoke.set(consent,{enabled:false,version}); revoke.delete(location);
    await assertSucceeds(revoke.commit());
    assert.equal((await getDoc(doc(p(dbB),'locations','alice'))).exists(),false);
    await assertFails(setDoc(location,fix));

    const noteFor = (db: typeof dbA) => doc(p(db),'notes', 'sample');
    const note = { id:'sample', author_id:'alice', day:'2026-12-07', body:'A private synthetic note.', created_at:timestamp, updated_at:timestamp };
    await assertFails(setDoc(noteFor(dbC),note));
    await assertSucceeds(setDoc(noteFor(dbA),note));
    assert.equal((await assertSucceeds(getDoc(noteFor(dbB)))).data()?.body, note.body);
    await assertFails(setDoc(noteFor(dbB), { ...note, body:'not mine' }));
    await assertFails(deleteDoc(noteFor(dbB)));
    await assertFails(getDoc(noteFor(dbC)));
    const report = doc(dbB,'sparkReports','synthetic');
    const request = { reporter_id:'bob', pair_id:pid, kind:'memory', content_id:'sample', reason:'other', details:'synthetic', created_at:serverTimestamp() };
    await assertFails(setDoc(report, {...request,reported_content:'fabricated'}));
    await assertSucceeds(setDoc(report, {...request,reported_content:note.body}));
    await assertFails(getDoc(report));
    const receiving = doc(dbB,'sparkPushDevices','bob');
    const publish = {
      owner:'bob', pair_id:pid, registration_id:'01234567-89ab-4cde-8f01-23456789abcd', platform:'ios',
      optIn:true, sessionActive:true, token:'ExpoPushToken[fixture_123456789]', language:'de',
      optedInAt:serverTimestamp(), expiresAt:Timestamp.fromMillis(Date.now() + 60_000),
    };
    await assertSucceeds(setDoc(receiving,publish));
    assert.equal((await assertSucceeds(getDoc(receiving))).data()?.owner,'bob');
    await assertFails(getDoc(doc(dbA,'sparkPushDevices','bob')));
    await assertFails(setDoc(doc(dbA,'sparkPushDevices','bob'),publish));
    await assertFails(getDocs(collection(dbB,'sparkPushDevices')));
    await assertFails(setDoc(receiving,{...publish,pair_id:old}));
    await assertFails(setDoc(receiving,{...publish,token:'not-token'}));
    const msgId = 'aaaa4567-89ab-4cde-8f01-23456789abcd';
    const msg = doc(p(dbA),'messages',msgId);
    const data = {id:msgId, couple_id:pid, author_id:'alice', kind:'text', body:'Synthetic message.',
      completed_at:null, memory_id:null, created_at:timestamp};
    await assertFails(setDoc(msg,{...data,push_queued_at:Timestamp.fromMillis(0)}));
    await assertFails(setDoc(msg,{...data,kind:'task',push_queued_at:serverTimestamp()}));
    await assertSucceeds(setDoc(msg,{...data,push_queued_at:serverTimestamp()}));
    // Old unresolved tasks are still visible even after they leave the 120-message history.
    const taskId = 'bbbb4567-89ab-4cde-8f01-23456789abcd';
    const task = doc(p(dbA), 'messages', taskId);
    await assertSucceeds(setDoc(task, { ...data, id:taskId, kind:'task', body:'An older task.',
      created_at:'2026-12-06T01:25:40.000Z' }));
    await env.withSecurityRulesDisabled(async context => {
      const admin = context.firestore();
      const seed = writeBatch(admin);
      for (let i = 0; i < 120; i++) {
        const id = 'synthetic-' + i;
        seed.set(doc(p(admin), 'messages', id), { ...data, id });
      }
      await seed.commit();
    });
    const recent = query(collection(p(dbB), 'messages'), orderBy('created_at', 'desc'), limit(120));
    const openTasks = (db: typeof dbA) => query(collection(p(db), 'messages'),
      where('kind', '==', 'task'), where('completed_at', '==', null));
    assert.equal((await assertSucceeds(getDocs(recent))).docs.some(row => row.id === taskId), false);
    assert.deepEqual((await assertSucceeds(getDocs(openTasks(dbB)))).docs.map(row => row.id), [taskId]);
    await assertFails(getDocs(openTasks(dbC)));
    await assertSucceeds(updateDoc(doc(p(dbB), 'messages', taskId), { completed_at:timestamp }));
    assert.equal((await assertSucceeds(getDocs(openTasks(dbA)))).empty, true);
    assert.equal((await assertSucceeds(getDoc(task))).data()?.body, 'An older task.');

    // Task roles are enforced even if an older client or a custom caller writes directly.
    const mt = (db: typeof dbA, id: string) => doc(p(db), 'messages', id);
    const makeTask = (id: string, scope?: 'partner' | 'shared') => ({
      ...data, id, kind: 'task', ...(scope ? { task_scope: scope } : {}),
    });
    await assertFails(setDoc(mt(dbA, 'wrong-type'), { ...makeTask('wrong-type'), task_scope: 'everyone' }));
    await assertFails(setDoc(mt(dbA, 'resolved-at-create'), { ...makeTask('resolved-at-create'), task_resolution: 'declined' }));
    await assertFails(setDoc(mt(dbA, 'preapproved'), { ...makeTask('preapproved', 'shared'), task_approvals:['alice'] }));
    await assertFails(setDoc(mt(dbA, 'text-with-scope'), { ...data, id: 'text-with-scope', task_scope: 'shared' }));
    await assertFails(updateDoc(msg, { task_resolution:'withdrawn' }));
    for (const [id, scope] of [['legacy', undefined], ['partner', 'partner'], ['shared', 'shared']] as const) {
      await assertSucceeds(setDoc(mt(dbA, id), makeTask(id, scope)));
      await assertFails(updateDoc(mt(dbC, id), { completed_at:timestamp }));
      await assertFails(updateDoc(mt(dbB, id), { task_resolution:'withdrawn' }));
      await assertFails(updateDoc(mt(dbA, id), { task_resolution:'declined' }));
      await assertFails(updateDoc(mt(dbA, id), { task_scope:scope === 'shared' ? 'partner' : 'shared', completed_at:timestamp }));
      if (scope === 'shared') {
        await assertFails(updateDoc(mt(dbB, id), { task_resolution:'declined' }));
        await assertFails(updateDoc(mt(dbA, id), { completed_at:timestamp }));
        await assertFails(updateDoc(mt(dbA, id), { task_approvals:['alice','bob'], completed_at:timestamp }));
        await assertFails(updateDoc(mt(dbA, id), { task_approvals:['bob'] }));
        await assertFails(updateDoc(mt(dbA, id), { task_approvals:['alice'], completed_at:timestamp }));
        await assertSucceeds(updateDoc(mt(dbA, id), { task_approvals:['alice'] }));
        assert.equal((await assertSucceeds(getDoc(mt(dbB, id)))).data()?.completed_at, null);
        await assertFails(updateDoc(mt(dbA, id), { task_approvals:['alice','alice'], completed_at:timestamp }));
        await assertFails(updateDoc(mt(dbB, id), { task_approvals:['bob','alice'], completed_at:timestamp }));
        await assertFails(updateDoc(mt(dbB, id), { task_approvals:['alice','bob'] }));
        await assertSucceeds(updateDoc(mt(dbB, id), { task_approvals:['alice','bob'], completed_at:timestamp }));
      } else {
        await assertFails(updateDoc(mt(dbA, id), { completed_at:timestamp }));
        await assertSucceeds(updateDoc(mt(dbB, id), { completed_at:timestamp }));
      }
      await assertFails(updateDoc(mt(dbB, id), { completed_at:'2026-12-08T01:25:40.000Z' }));
    }
    await assertSucceeds(setDoc(mt(dbA, 'shared-by-partner'), makeTask('shared-by-partner', 'shared')));
    await assertSucceeds(updateDoc(mt(dbB, 'shared-by-partner'), { task_approvals:['bob'] }));
    await assertSucceeds(updateDoc(mt(dbA, 'shared-by-partner'), { task_approvals:['bob','alice'], completed_at:timestamp }));
    await assertSucceeds(setDoc(mt(dbA, 'to-decline'), makeTask('to-decline', 'partner')));
    await assertSucceeds(updateDoc(mt(dbB, 'to-decline'), { task_resolution:'declined' }));
    await assertFails(updateDoc(mt(dbB, 'to-decline'), { completed_at:timestamp }));
    await assertFails(updateDoc(mt(dbA, 'to-decline'), { task_resolution:null }));
    await assertSucceeds(setDoc(mt(dbA, 'to-withdraw'), makeTask('to-withdraw', 'shared')));
    await assertSucceeds(updateDoc(mt(dbA, 'to-withdraw'), { task_resolution:'withdrawn' }));
    await assertFails(updateDoc(mt(dbB, 'to-withdraw'), { completed_at:timestamp }));
    assert.equal((await assertSucceeds(getDoc(mt(dbB, 'to-withdraw')))).data()?.task_resolution, 'withdrawn');

    const source = 'memory-source';
    const memoryId = 'task-' + source;
    const originalText = 'A completed task that should become a memory. '.repeat(20).trim();
    await assertSucceeds(setDoc(mt(dbA, source), { ...makeTask(source, 'shared'), body:originalText }));
    const mn = (db: typeof dbA) => doc(p(db),'notes',memoryId);
    const draft = { id:memoryId, source_task_id:source, author_id:'bob', day:'2026-12-07',
      body:originalText, created_at:timestamp, updated_at:timestamp };
    const convert = (db: typeof dbA, body = originalText) => {
      const batch = writeBatch(db);
      batch.update(mt(db, source), { memory_id:memoryId });
      batch.set(mn(db), { ...draft, body });
      return batch.commit();
    };
    await assertFails(setDoc(mn(dbB), { ...note, id:memoryId, author_id:'bob' }));
    await assertFails(convert(dbB));
    await assertSucceeds(updateDoc(mt(dbA, source), { task_approvals:['alice'] }));
    await assertFails(convert(dbB));
    await assertSucceeds(updateDoc(mt(dbB, source), { task_approvals:['alice','bob'], completed_at:timestamp }));
    assert.equal((await assertSucceeds(getDoc(mn(dbA)))).exists(), false);
    await assertFails(setDoc(mn(dbB), draft));
    await assertFails(updateDoc(mt(dbB, source), { memory_id:memoryId }));
    await assertFails(convert(dbC));
    await assertFails(convert(dbB, 'A different body.'));
    await assertSucceeds(convert(dbB));
    assert.equal((await assertSucceeds(getDoc(mn(dbA)))).data()?.body, originalText);
    assert.equal((await assertSucceeds(getDoc(mt(dbA, source)))).data()?.memory_id, memoryId);
    await assertFails(convert(dbB));
    await assertSucceeds(updateDoc(mn(dbB), { body:originalText + ' Edits stay with the memory.', updated_at:timestamp }));
    await assertFails(updateDoc(mn(dbB), { source_task_id:'another-message' }));
    await assertFails(getDoc(mn(dbC)));
    await assertSucceeds(deleteDoc(mn(dbB)));
    await assertFails(convert(dbB));

    const block = writeBatch(dbB);
    block.update(p(dbB), { status:'closed' });
    block.set(doc(dbB,'sparkBlocks','bob','accounts','alice'), { created_at:serverTimestamp(), pair_id:pid });
    await assertSucceeds(block.commit());
    await assertFails(setDoc(receiving,publish));
    await assertSucceeds(deleteDoc(receiving));
    await assertFails(getDoc(noteFor(dbB)));
    const ownNotes = query(collection(p(dbA), 'notes'), where('author_id', '==', 'alice'));
    const owned = await assertSucceeds(getDocs(ownNotes));
    assert.deepEqual(owned.docs.map(note => note.id), ['sample']);
    await assertSucceeds(deleteDoc(noteFor(dbA)));
    const aliceDevice = (firestore: typeof dbA) => doc(firestore, 'sparkPushDevices', 'alice');
    await env.withSecurityRulesDisabled(async c => {
      await setDoc(aliceDevice(c.firestore()), { owner: 'alice', pair_id: pid, registration_id: 'separate-installation' });
    });
    await assertFails(deleteDoc(aliceDevice(dbB)));
    const accountCleanup = writeBatch(dbA);
    accountCleanup.delete(aliceDevice(dbA));
    accountCleanup.delete(doc(dbA, 'sparkUsers', 'alice'));
    await assertSucceeds(accountCleanup.commit());
    assert.equal((await assertSucceeds(getDoc(aliceDevice(dbA)))).exists(), false);
    assert.equal((await assertSucceeds(getDoc(doc(dbA, 'sparkUsers', 'alice')))).exists(), false);
    // After a re-auth challenge, retry can reach Auth deletion even with no profile/device.
    await assertSucceeds(deleteDoc(aliceDevice(dbA)));
  } finally { await env.cleanup(); }
});

test('IAM-free relay can read only its pilot queue and live opted-in device', {
  skip: !process.env.FIRESTORE_EMULATOR_HOST, timeout: 90000,
}, async () => {
  const marker = '    match /{document=**} { allow read, write: if false; }';
  const base = await readFile('firebase/firestore.spark.rules','utf8');
  const overlay = await readFile('firebase/push-pilot.rules.fragment','utf8');
  const env = await initializeTestEnvironment({projectId:'demo-biz-spark',
    firestore:{rules:base.replace(marker, () => overlay + marker)}});
  await env.clearFirestore();
  const pid='ABCDEF012345', id='12345678-1234-4321-8234-123456789012';
  const sender='fixtureAlice', recipient='fixtureBob', relay='fixtureRelay';
  const user=env.authenticatedContext(sender,{email_verified:true}).firestore(),
    worker=env.authenticatedContext(relay,{email_verified:false}).firestore();
  const stamp=Timestamp.fromMillis(Date.now()-3000);
  try {
    await env.withSecurityRulesDisabled(async c=>{
      const db=c.firestore(), batch=writeBatch(db);
      batch.set(doc(db,'pushPilotControl','relay'),{uid:relay,enabled:true});
      batch.set(doc(db,'sparkPairs',pid),{members:[sender,recipient],status:'active'});
      batch.set(doc(db,'sparkUsers',sender),{pair_id:pid});
      batch.set(doc(db,'sparkUsers',recipient),{pair_id:pid});
      batch.set(doc(db,'sparkPushDevices',recipient),{owner:recipient,pair_id:pid,platform:'ios',optIn:true,
        sessionActive:true,token:'ExpoPushToken[fixture_123456789]',language:'en',optedInAt:stamp,
        expiresAt:Timestamp.fromMillis(Date.now()+60000)});
      await batch.commit();
    });
    const e={pair_id:pid,sender,recipient,queued_at:serverTimestamp()};
    await assertFails(setDoc(doc(user,'pushPilotQueue',id),e));
    async function submit(extra:{recipient?:string;body?:string}={}) {
      const b=writeBatch(user);
      b.set(doc(user,'sparkPairs',pid,'messages',id),{id,couple_id:pid,author_id:sender,kind:'text',
        body:'Synthetic only',completed_at:null,memory_id:null,created_at:new Date().toISOString(),push_queued_at:serverTimestamp()});
      b.set(doc(user,'pushPilotQueue',id),{...e,...extra});
      return b.commit();
    }
    await assertFails(submit({recipient:sender}));
    await assertFails(submit({body:'private'}));
    await assertSucceeds(submit());
    await assertFails(submit());
    await assertFails(getDocs(query(collection(user,'pushPilotQueue'),limit(2))));
    await assertFails(getDocs(query(collection(worker,'pushPilotQueue'),limit(3))));
    await assertSucceeds(getDocs(query(collection(worker,'pushPilotQueue'),limit(2))));
    await assertSucceeds(getDoc(doc(worker,'pushPilotQueue',id)));
    await assertFails(getDoc(doc(worker,'sparkPairs',pid,'messages',id)));
    await assertFails(getDoc(doc(worker,'sparkUsers',recipient)));
    await assertFails(getDocs(collection(worker,'sparkPushDevices')));
    await assertSucceeds(getDoc(doc(worker,'sparkPushDevices',recipient)));
    await assertFails(setDoc(doc(worker,'pushPilotControl','relay'),{uid:relay,enabled:true}));
    await assertFails(setDoc(doc(user,'pushPilotDispatch',id),{claimed_at:serverTimestamp()}));
    await assertSucceeds(setDoc(doc(worker,'pushPilotDispatch',id),{claimed_at:serverTimestamp()}));
    await assertFails(setDoc(doc(worker,'pushPilotDispatch',id),{claimed_at:serverTimestamp()}));
    await assertSucceeds(updateDoc(doc(user,'sparkPairs',pid),{status:'closed'}));
    await assertFails(getDoc(doc(worker,'pushPilotQueue',id)));
    await assertFails(getDoc(doc(worker,'sparkPushDevices',recipient)));
  } finally { await env.cleanup(); }
});

test('release relay device access requires a fresh claim for the same recipient', {
  skip: !process.env.FIRESTORE_EMULATOR_HOST, timeout: 90000,
}, async () => {
  const { mkdtemp, rm } = await import('node:fs/promises');
  const { tmpdir } = await import('node:os');
  const { join } = await import('node:path');
  const { execFileSync } = await import('node:child_process');
  const dir=await mkdtemp(join(tmpdir(),'biz-push-rules-'));
  try {
    const rulesFile=join(dir,'test.release-candidate.rules');
    execFileSync(process.execPath,['scripts/render-push-release-rules.mjs','biz-bize-65c02',rulesFile]);
    const env=await initializeTestEnvironment({projectId:'demo-biz-spark',firestore:{rules:await readFile(rulesFile,'utf8')}});
    await env.clearFirestore();
    try {
      const now=Date.now(), stamp=Timestamp.fromMillis(now-3000);
      const pid='ABCDEF012345', id='12345678-1234-4321-8234-123456789012', sender='fixtureAlice', recipient='fixtureBob', relay='fixtureRelay';
      await env.withSecurityRulesDisabled(async c=>{
        const db=c.firestore(), batch=writeBatch(db);
        batch.set(doc(db,'pushReleaseControl','relay'),{uid:relay,enabled:true});
        batch.set(doc(db,'sparkPairs',pid),{members:[sender,recipient],status:'active'});
        batch.set(doc(db,'sparkUsers',sender),{pair_id:pid});
        batch.set(doc(db,'sparkUsers',recipient),{pair_id:pid});
        batch.set(doc(db,'sparkPairs',pid,'messages',id),{kind:'text',author_id:sender,push_queued_at:stamp,body:'Synthetic only'});
        batch.set(doc(db,'pushReleaseQueue',id),{pair_id:pid,sender,recipient,queued_at:stamp});
        for(const uid of [sender,recipient]) batch.set(doc(db,'sparkPushDevices',uid),{owner:uid,pair_id:pid,platform:'ios',optIn:true,
          sessionActive:true,token:'ExpoPushToken[fixture_123456789]',language:'en',optedInAt:stamp,expiresAt:Timestamp.fromMillis(now+60000)});
        await batch.commit();
      });
      const db=env.authenticatedContext(relay,{email_verified:false}).firestore();
      const device=(uid:string)=>doc(db,'sparkPushDevices',uid);
      await assertFails(getDoc(device(recipient)));
      await assertFails(getDoc(doc(db,'sparkPairs',pid,'messages',id)));
      await assertFails(getDocs(collection(db,'sparkPushDevices')));
      const claim=(uid:string)=>{
        const b=writeBatch(db);
        b.set(doc(db,'pushReleaseDispatch',id),{claimed_at:serverTimestamp()});
        b.set(doc(db,'pushReleaseAccess',uid),{pair_id:pid,message_id:id,claimed_at:serverTimestamp()});
        return b.commit();
      };
      await assertFails(claim(sender));
      await assertSucceeds(claim(recipient));
      await assertSucceeds(getDoc(device(recipient)));
      await assertFails(getDoc(device(sender)));
      await assertFails(claim(recipient));
    } finally { await env.cleanup(); }
  } finally { await rm(dir,{recursive:true,force:true}); }
});

test('unified global relay gate prevents replay and requires a fresh recipient claim', {
  skip: !process.env.FIRESTORE_EMULATOR_HOST || !process.env.BIZBIZE_TASK_RULES_CANDIDATE, timeout: 90000,
}, async () => {
  const rulesFile=process.env.BIZBIZE_TASK_RULES_CANDIDATE!;
  {
    const env=await initializeTestEnvironment({projectId:'demo-biz-spark',firestore:{rules:await readFile(rulesFile,'utf8')}});
    await env.clearFirestore();
    try {
      const now=Date.now(), stamp=Timestamp.fromMillis(now-3000);
      const pid='ABCDEF012345', id='12345678-1234-4321-8234-123456789012', sender='fixtureAlice', recipient='fixtureBob', relay='fixtureRelay';
      await env.withSecurityRulesDisabled(async c=>{
        const db=c.firestore(), batch=writeBatch(db);
        batch.set(doc(db,'pushReleaseControl','relay'),{uid:relay,enabled:true});
        batch.set(doc(db,'sparkPairs',pid),{members:[sender,recipient],status:'active'});
        batch.set(doc(db,'sparkUsers',sender),{pair_id:pid});
        batch.set(doc(db,'sparkUsers',recipient),{pair_id:pid});
        batch.set(doc(db,'sparkPairs',pid,'messages',id),{kind:'text',author_id:sender,push_queued_at:stamp,body:'Synthetic only'});
        batch.set(doc(db,'pushReleaseQueue',id),{pair_id:pid,sender,recipient,queued_at:stamp});
        for(const uid of [sender,recipient]) batch.set(doc(db,'sparkPushDevices',uid),{owner:uid,pair_id:pid,platform:'ios',optIn:true,
          sessionActive:true,token:'ExpoPushToken[fixture_123456789]',language:'en',optedInAt:stamp,expiresAt:Timestamp.fromMillis(now+60000)});
        await batch.commit();
      });
      const db=env.authenticatedContext(relay,{email_verified:false}).firestore();
      const device=(uid:string)=>doc(db,'sparkPushDevices',uid);
      await assertFails(getDoc(device(recipient)));
      await assertFails(getDoc(doc(db,'sparkPairs',pid,'messages',id)));
      await assertFails(getDocs(collection(db,'sparkPushDevices')));
      const claim=(uid:string)=>{
        const b=writeBatch(db);
        b.set(doc(db,'pushReleaseDispatch',id),{claimed_at:serverTimestamp()});
        b.set(doc(db,'pushReleaseAccess',uid),{pair_id:pid,message_id:id,claimed_at:serverTimestamp()});
        return b.commit();
      };
      await assertFails(claim(recipient)); // No pair gate is enabled by default.
      const gate = (pilotPair:string, allPairs=false, startAt?: Timestamp) => env.withSecurityRulesDisabled(async c=>
        setDoc(doc(c.firestore(),'pushReleaseControl','relay'),{uid:relay,enabled:true,pilotPair,allPairs,...(startAt?{startAt}:{})}));
      await gate('0123456789AB');
      await assertFails(getDoc(doc(db,'pushReleaseQueue',id)));
      await assertFails(claim(recipient));
      await gate('', true); // No global start timestamp: stays closed.
      await assertFails(getDoc(doc(db,'pushReleaseQueue',id)));
      await gate('', true, Timestamp.fromMillis(now + 60000));
      await assertFails(getDoc(doc(db,'pushReleaseQueue',id)));
      await gate('', true, Timestamp.fromMillis(now - 1000)); // No replay of older messages.
      await assertFails(getDoc(doc(db,'pushReleaseQueue',id)));
      await gate(pid);
      await assertSucceeds(getDoc(doc(db,'pushReleaseQueue',id)));
      await gate('', true, Timestamp.fromMillis(now - 5000));
      await assertSucceeds(getDoc(doc(db,'pushReleaseQueue',id)));
      const freshId='12345678-1234-4321-8234-123456789013';
      const senderDb=env.authenticatedContext(sender,{email_verified:true}).firestore();
      const sendNew=(target:string)=>{
        const b=writeBatch(senderDb);
        b.set(doc(senderDb,'sparkPairs',pid,'messages',freshId),{id:freshId,couple_id:pid,author_id:sender,
          kind:'text',body:'New synthetic message',reply_to:id,created_at:new Date().toISOString(),memory_id:null,completed_at:null,push_queued_at:serverTimestamp()});
        b.set(doc(senderDb,'pushReleaseQueue',freshId),{pair_id:pid,sender,recipient:target,queued_at:serverTimestamp()});
        return b.commit();
      };
      await assertFails(sendNew('someone-else'));
      await assertSucceeds(sendNew(recipient));
      await assertSucceeds(getDoc(doc(db,'pushReleaseQueue',freshId)));
      await assertFails(getDoc(doc(db,'sparkPairs',pid,'messages',freshId)));
      await assertFails(claim(sender));
      await assertSucceeds(claim(recipient));
      await assertSucceeds(getDoc(device(recipient)));
      await assertFails(getDoc(device(sender)));
      await assertFails(claim(recipient));
    } finally { await env.cleanup(); }
  }
});
