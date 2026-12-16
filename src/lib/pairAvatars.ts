import type { Member, Message } from '../types';
import { taskApprovals } from '../../firebase/functions/src/task-policy';

export function pairAvatar(member: Member) { return member.slot === 1 ? 'Rex' : member.slot === 2 ? 'Teddy' : undefined; }

export function taskParticipants(task: Message, members: readonly Member[]) {
  const pair = members.filter(member => member.couple_id === task.couple_id && pairAvatar(member));
  const author = pair.find(member => member.user_id === task.author_id);
  const approvals = task.task_scope === 'shared' ? pair.filter(member => taskApprovals(task).includes(member.user_id))
    : task.completed_at && author && pair.length === 2 ? pair.filter(member => member !== author) : [];
  return { author, approvals };
}
