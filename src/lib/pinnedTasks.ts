import type { Message } from '../types';
import { taskIsOpen } from '../../firebase/functions/src/task-policy';

/** Newest outstanding task first; a local completion stays pinned until its write settles. */
export function selectPinnedTasks(messages: readonly Message[], completing: readonly Message[] = []): Message[] {
  const open = new Map<string, Message>();
  for (const message of [...messages, ...completing]) {
    if (taskIsOpen(message)) open.set(message.id, message);
  }
  return [...open.values()].sort(
    (a, b) => b.created_at.localeCompare(a.created_at) || a.id.localeCompare(b.id),
  );
}
