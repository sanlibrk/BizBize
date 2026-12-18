import assert from 'node:assert/strict';
import test from 'node:test';
import { confirmedMessage } from '../src/lib/sparkChatSnapshot';
import { canReportChatMessage } from '../src/lib/chatMessageReport';

test('legacy incoming message without embedded id can render and be reported by document id', () => {
  const message = confirmedMessage({
    id: 'qa-message',
    data: () => ({ author_id: 'peer', kind: 'text', body: 'Bugün kahveye ne dersin?' }),
    metadata: { hasPendingWrites: false, fromCache: false, isEqual: () => false },
  });
  assert.equal(message.id, 'qa-message');
  assert.equal(message.body, 'Bugün kahveye ne dersin?');
  assert.equal(canReportChatMessage(true, 'viewer', message.author_id, message.id), true);
});

test('document path beats an inconsistent embedded id without changing delivery metadata', () => {
  const message = confirmedMessage({
    id: 'real-id',
    data: () => ({ id: 'stale-id', delivered: true }),
    metadata: { hasPendingWrites: true, fromCache: true, isEqual: () => false },
  });
  assert.equal(message.id, 'real-id');
  assert.deepEqual(message.sync, { accepted: false, fresh: false, delivered: false });
});

test('missing or malformed report metadata cannot crash the row or enable reporting', () => {
  for (const value of [undefined, null, false, 4, {}, ' ']) {
    assert.equal(canReportChatMessage(true, value, 'peer', 'id'), false);
    assert.equal(canReportChatMessage(true, 'viewer', value, 'id'), false);
    assert.equal(canReportChatMessage(true, 'viewer', 'peer', value), false);
  }
  assert.equal(canReportChatMessage(true, 'viewer', 'viewer', 'id'), false);
  assert.equal(canReportChatMessage(false, 'viewer', 'peer', 'id'), false);
});

test('paired client can load and use the id of a legacy message under Spark rules', {
  skip: !process.env.FIRESTORE_EMULATOR_HOST,
}, async () => {
  const { readFile } = await import('node:fs/promises');
  const { assertSucceeds, initializeTestEnvironment } = await import('@firebase/rules-unit-testing');
  const { collection, doc, getDocsFromServer, orderBy, query, setDoc } = await import('firebase/firestore');
  const env = await initializeTestEnvironment({
    projectId: 'demo-biz-snapshot',
    firestore: { rules: await readFile('firebase/firestore.spark.rules', 'utf8') },
  });
  const pairId = 'ABCD1234ABCD';
  try {
    await env.withSecurityRulesDisabled(async context => {
      const db = context.firestore();
      await setDoc(doc(db, 'sparkPairs', pairId), { members: ['viewer', 'peer'], status: 'active' });
      await setDoc(doc(db, 'sparkUsers', 'viewer'), { pair_id: pairId });
      await setDoc(doc(db, 'sparkPairs', pairId, 'messages', 'qa-message'), {
        author_id: 'peer', couple_id: pairId, kind: 'text', body: 'Bugün kahveye ne dersin?',
        created_at: '2026-12-18T16:24:00.000Z', completed_at: null, memory_id: null,
      });
    });
    const db = env.authenticatedContext('viewer', { email_verified: true }).firestore();
    const messages = query(collection(db, 'sparkPairs', pairId, 'messages'), orderBy('created_at', 'desc'));
    const snapshot = await assertSucceeds(getDocsFromServer(messages));
    assert.equal(snapshot.size, 1);
    assert.equal(snapshot.docs[0].data().id, undefined);
    const message = confirmedMessage(snapshot.docs[0]);
    assert.equal(message.id, 'qa-message');
    assert.equal(canReportChatMessage(true, 'viewer', message.author_id, message.id), true);
  } finally {
    await env.cleanup();
  }
});
