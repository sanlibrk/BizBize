import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { selectPinnedTasks } from '../src/lib/pinnedTasks';
import type { Message } from '../src/types';

const message = (id: string, options: Partial<Message> = {}): Message => ({
  id, couple_id: 'pair', author_id: 'partner', kind: 'task', body: id, completed_at: null,
  created_at: '2026-12-09T10:00:00.000Z', memory_id: null, ...options,
});
test('pins open tasks only, newest first, and does not mutate the history', () => {
  const history = [message('old'), message('note', {kind: 'text'}), message('done', {completed_at: 'completed'}), message('new', {created_at: '2026-12-09T20:00:00.000Z'})];
  assert.deepEqual(selectPinnedTasks(history).map(m => m.id), ['new', 'old']);
  assert.deepEqual(history.map(m => m.id), ['old', 'note', 'done', 'new']);
});
test('completion remains pinned until the in-flight write settles, with no duplicates', () => {
  const old = message('old');
  assert.deepEqual(selectPinnedTasks([old], [old]).map(m => m.id), ['old']);
  assert.deepEqual(selectPinnedTasks([], [old]).map(m => m.id), ['old']);
  assert.deepEqual(selectPinnedTasks([message('old', {completed_at: 'completed'})]), []);
});
