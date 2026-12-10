import test from 'node:test';
import assert from 'node:assert/strict';
import { commitChatMessage } from '../src/lib/chatCommit';

test('a rejected push batch falls back to the same plain chat message', async () => {
  const writes: string[] = [];
  await commitChatMessage(async () => { writes.push('plain'); }, async () => {
    writes.push('batch');
    throw Object.assign(new Error('rules'), { code:'permission-denied' });
  }, () => true);
  assert.deepEqual(writes, ['batch','plain']);
});

test('never retries after ambiguous failure or session change', async () => {
  let plain = 0;
  for (const [code, signedIn] of [['unavailable', true], ['permission-denied', false]] as const) {
    const bad = Object.assign(new Error(code), {code});
    await assert.rejects(commitChatMessage(async () => {plain++;}, async () => {throw bad;}, () => signedIn), bad);
  }
  assert.equal(plain, 0);
});

test('without queue mode writes only the original message', async () => {
  let plain = 0;
  await commitChatMessage(async () => {plain++;}, undefined, () => true);
  assert.equal(plain, 1);
});
