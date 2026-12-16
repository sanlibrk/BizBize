import assert from 'node:assert/strict';
import { test } from 'node:test';
import { pairAvatar, taskParticipants } from '../src/lib/pairAvatars';
import type { Message } from '../src/types';

const members = [{ user_id: 'a', couple_id: 'pair', slot: 1 }, { user_id: 'b', couple_id: 'pair', slot: 2 }, { user_id: 'x', couple_id: 'other', slot: 2 }];
const task: Message = { id: 'task', couple_id: 'pair', author_id: 'a', kind: 'task', body: 'task', completed_at: null, memory_id: null, created_at: '2026-12-16' };
test('Pair characters derive from stable slots, not viewer, names, or order', () => {
  assert.deepEqual(members.slice(0, 2).map(pairAvatar), ['Rex', 'Teddy']);
  assert.equal(taskParticipants(task, [...members].reverse()).author?.user_id, 'a');
});
test('Joint task badges identify actual approvals and ignore invalid or duplicate identities', () => {
  const shared = { ...task, task_scope: 'shared' as const };
  assert.deepEqual(taskParticipants(shared, members).approvals, []);
  assert.deepEqual(taskParticipants({ ...shared, task_approvals: ['b', 'b', 'x'] }, members).approvals.map(x => x.user_id), ['b']);
  assert.deepEqual(taskParticipants({ ...shared, task_approvals: ['b', 'a'], completed_at: 'now' }, members).approvals.map(x => x.user_id), ['a', 'b']);
  assert.deepEqual(taskParticipants({ ...task, completed_at: 'now' }, members).approvals.map(x => x.user_id), ['b']);
});
