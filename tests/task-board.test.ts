import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Message } from '../src/types';
import { boardApprovals, taskBoardSections } from '../src/lib/taskBoard';

const pair='ABCDEF123456', viewer='rex', peer='teddy';
const task=(n:number, extra:Partial<Message>={}):Message=>({
  id:'id'+n,couple_id:pair,author_id:viewer,kind:'task',task_scope:'partner',body:'A task',
  created_at:new Date(n*1000).toISOString(),completed_at:null,memory_id:null,...extra,
});
const ids=(items:Message[])=>items.map(m=>m.id);

test('board uses current turn, including shared approval, and retains open legacy assignments',()=>{
  const input=[task(1),task(2,{author_id:peer}),task(3,{task_scope:'shared',task_approvals:[viewer]}),
    task(4,{task_scope:'shared',task_approvals:[peer]}),task(5,{author_id:peer,task_scope:undefined}),task(6,{task_scope:'shared'})];
  const sections=taskBoardSections(input,[],pair,viewer,peer);
  assert.deepEqual(ids(sections.yours),['id6','id5','id4','id2']);
  assert.deepEqual(ids(sections.waiting),['id3','id1']);
  assert.deepEqual(sections.finished,[]);
});

test('completed and closed history supersede stale open snapshot; cross-pair and duplicate rows are excluded',()=>{
  const open=[task(1),task(2),task(3),task(3),task(4,{author_id:'someone'}),task(5,{couple_id:'other'}),task(6,{kind:'text'})];
  const done=task(1,{completed_at:'2026-12-16T12:00:00.000Z'});
  const cancelled=task(2,{task_resolution:'withdrawn'});
  const sections=taskBoardSections(open,[done,done,cancelled],pair,viewer,peer);
  assert.deepEqual(ids(sections.waiting),['id3']);
  assert.deepEqual(ids(sections.finished),['id1']);
  assert.deepEqual(taskBoardSections(open,[],pair,viewer,viewer),{yours:[],waiting:[],finished:[]});
});

test('approval count shows only distinct actual pair members',()=>{
  assert.equal(boardApprovals(task(1,{task_scope:'shared',task_approvals:[viewer,viewer,'unrelated']}),viewer,peer),1);
  assert.equal(boardApprovals(task(2,{task_scope:'shared',task_approvals:[viewer,peer]}),viewer,peer),2);
  assert.equal(boardApprovals(task(3),viewer,peer),undefined);
});
