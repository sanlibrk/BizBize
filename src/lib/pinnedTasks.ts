import type { Message } from '../types';

/** Newest outstanding task first; a local completion stays pinned until its write settles. */
export function selectPinnedTasks(messages: readonly Message[], completing: readonly Message[] = []): Message[] {
  const open = new Map<string, Message>();
  for (const message of [...messages, ...completing]) {
    if (message.kind === 'task' && message.completed_at == null) open.set(message.id, message);
  }
  return [...open.values()].sort(
    (a, b) => b.created_at.localeCompare(a.created_at) || a.id.localeCompare(b.id),
  );
}
