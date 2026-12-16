import type { LiveLocation, Member, Message } from '../types';
import { taskApprovals } from '../../firebase/functions/src/task-policy';

export function pairAvatar(member: Member): 'Rex' | 'Teddy' | undefined { return member.slot === 1 ? 'Rex' : member.slot === 2 ? 'Teddy' : undefined; }

export function taskParticipants(task: Message, members: readonly Member[]) {
  const pair = members.filter(member => member.couple_id === task.couple_id && pairAvatar(member));
  const author = pair.find(member => member.user_id === task.author_id);
  const approvals = task.task_scope === 'shared' ? pair.filter(member => taskApprovals(task).includes(member.user_id))
    : task.completed_at && author && pair.length === 2 ? pair.filter(member => member !== author) : [];
  const resolver = task.task_resolution === 'withdrawn' ? author
    : task.task_resolution === 'declined' && task.task_scope !== 'shared' && author && pair.length === 2
      ? pair.find(member => member !== author) : undefined;
  return { author, approvals, resolver };
}

/** Match a bundled mascot to the shared point's owner and pair, never a profile photo. */
export function locationMascot(location: LiveLocation, members: readonly Member[] = []) {
  if (!location.sharing) return undefined;
  const member=members.find(member=>member.couple_id===location.couple_id&&member.user_id===location.user_id);
  return member ? pairAvatar(member) : undefined;
}
