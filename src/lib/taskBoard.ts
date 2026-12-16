import { taskActions, taskApprovals, taskIsOpen } from '../../firebase/functions/src/task-policy';
import { pairAvatar } from './pairAvatars';
import type { Member, Message } from '../types';

export const taskBoardOrder=['yours','waiting','finished'] as const;
export const recentCompletedTaskLimit=5;
export type TaskBoardSection=typeof taskBoardOrder[number];

/** The open feed may include older tasks, but completed tasks come only from loaded history. */
export function taskBoardSections(open:readonly Message[],history:readonly Message[],pair:string,viewer:string,peer:string) {
  const sections:Record<TaskBoardSection,Message[]>={yours:[],waiting:[],finished:[]};
  if(!pair||!viewer||!peer||viewer===peer)return sections;
  const eligible=(m:Message)=>m.couple_id===pair&&m.kind==='task'&&(m.author_id===viewer||m.author_id===peer)
    &&(m.task_scope==null||m.task_scope==='partner'||m.task_scope==='shared');
  const closed=new Set(history.filter(m=>eligible(m)&&!taskIsOpen(m)).map(m=>m.id));
  const seen=new Set<string>();
  for(const task of open) {
    if(!eligible(task)||!taskIsOpen(task)||closed.has(task.id)||seen.has(task.id))continue;
    seen.add(task.id);
    sections[taskActions(task,viewer).includes('complete')?'yours':'waiting'].push(task);
  }
  for(const task of history) {
    if(!eligible(task)||task.task_resolution!=null||!task.completed_at||!Number.isFinite(Date.parse(task.completed_at))||seen.has(task.id))continue;
    seen.add(task.id);
    sections.finished.push(task);
  }
  for(const tasks of [sections.yours,sections.waiting])tasks.sort((a,b)=>b.created_at.localeCompare(a.created_at)||a.id.localeCompare(b.id));
  sections.finished.sort((a,b)=>Date.parse(b.completed_at!)-Date.parse(a.completed_at!)||a.id.localeCompare(b.id));
  sections.finished=sections.finished.slice(0,recentCompletedTaskLimit);
  return sections;
}

export function boardApprovals(task:Message,viewer:string,peer:string) {
  if(task.task_scope!=='shared')return undefined;
  return new Set(taskApprovals(task).filter(id=>id===viewer||id===peer)).size;
}

/** At most one mascot per author, independent of who needs to act next. */
export function taskBoardAuthors(groups:Record<TaskBoardSection,Message[]>,members:readonly Member[],pair:string) {
  const ids=new Set([...groups.yours,...groups.waiting].map(task=>task.author_id));
  return ([1,2] as const).flatMap(slot=>{
    const member=members.find(member=>member.slot===slot&&member.couple_id===pair&&ids.has(member.user_id));
    const mascot=member&&pairAvatar(member);
    return member&&mascot?[{id:member.user_id,mascot}]:[];
  });
}
