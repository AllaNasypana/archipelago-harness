import { db } from './identity-fixtures.js';
import { insertGoal } from './goal-fixtures.js';
import { createUserWithWorkspace, insertProject } from './project-fixtures.js';

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export type StatusKind = 'complete' | 'reopen';

/** The Goal as the kind starts from it: Complete from Active at 100, Reopen from Completed at 100. */
export async function seedStatusGoal(
  kind: StatusKind,
  options: { status?: 'active' | 'completed' } = {},
) {
  const user = await createUserWithWorkspace();
  const projectId = await insertProject({
    workspaceId: user.workspaceId,
    name: 'Health',
    nameKey: 'health',
    priority: 1,
  });
  const goalId = await insertGoal({
    workspaceId: user.workspaceId,
    projectId,
    name: 'Run',
    nameKey: 'run',
    priority: 2,
    progress: 100,
    status: options.status ?? (kind === 'complete' ? 'active' : 'completed'),
  });
  return { ...user, projectId, goalId };
}

/** True once a session other than `holderPid` waits on a lock; false when `settled` ends the wait first. */
export async function waitsForLock(
  holderPid: number,
  settled: () => boolean,
): Promise<boolean> {
  for (let poll = 0; poll < 100 && !settled(); poll += 1) {
    const result = await db().query(
      `SELECT 1 FROM pg_stat_activity
       WHERE datname = current_database() AND wait_event_type = 'Lock' AND pid <> $1`,
      [holderPid],
    );
    if ((result.rowCount ?? 0) >= 1) return true;
    await sleep(50);
  }
  return false;
}
