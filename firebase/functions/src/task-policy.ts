export type TaskScope = 'partner' | 'shared';
export type TaskAction = 'complete' | 'decline' | 'withdraw';
export type TaskResolution = 'declined' | 'withdrawn';
type TaskRecord = {
  kind?: unknown;
  author_id?: unknown;
  task_scope?: unknown;
  task_resolution?: unknown;
  task_approvals?: unknown;
  completed_at?: unknown;
};

export function isTaskScope(value: unknown): value is TaskScope {
  return value === 'partner' || value === 'shared';
}

export function taskIsOpen(task: TaskRecord): boolean {
  return task.kind === 'task' && task.completed_at == null && task.task_resolution == null;
}

/** Missing scope is a legacy partner assignment. Membership is verified by the caller. */
export function taskActions(task: TaskRecord, uid: string): readonly TaskAction[] {
  if (!uid || typeof task.author_id !== 'string' || !task.author_id || !taskIsOpen(task)
    || (task.task_scope != null && !isTaskScope(task.task_scope))) return [];
  const sender = task.author_id === uid;
  if (task.task_scope === 'shared') {
    const actions: TaskAction[] = [];
    if (taskApprovals(task).length < 2 && !taskApprovals(task).includes(uid)) actions.push('complete');
    if (sender) actions.push('withdraw');
    return actions;
  }
  return sender ? ['withdraw'] : ['complete', 'decline'];
}

export function taskApprovals(task: TaskRecord): readonly string[] {
  return Array.isArray(task.task_approvals)
    ? task.task_approvals.filter((uid): uid is string => typeof uid === 'string') : [];
}

export function taskActionPatch(task: TaskRecord, uid: string, action: TaskAction, now: string) {
  if (action === 'complete') {
    if (task.task_scope !== 'shared') return { completed_at: now } as const;
    const task_approvals = [...taskApprovals(task), uid];
    return task_approvals.length === 2 ? { task_approvals, completed_at: now } : { task_approvals };
  }
  return { task_resolution: action === 'decline' ? 'declined' : 'withdrawn' } as const;
}
