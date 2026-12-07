import {
  cleanIdentity,
  closeIdentityDb,
  db,
} from '../../../../test/support/identity-fixtures.js';
import {
  goalRowsOf,
  goalTransitionsOf,
  insertGoal,
} from '../../../../test/support/goal-fixtures.js';
import {
  compileGoalsTestModule,
  type GoalsTestApp,
} from '../../../../test/support/goals-test-module.js';
import {
  createUserWithWorkspace,
  insertProject,
} from '../../../../test/support/project-fixtures.js';

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

describe('Archive / Restore Goal against a concurrent transition of the same Goal (int, US-03-07-api AC-4, NFR-003 D30)', () => {
  let app: GoalsTestApp;

  beforeEach(async () => {
    app = await compileGoalsTestModule();
  });

  afterEach(async () => {
    await cleanIdentity();
    await app?.moduleRef.close();
  });

  afterAll(closeIdentityDb);

  async function seed(archived: boolean) {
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
      archived,
    });
    return { ...user, projectId, goalId };
  }

  async function waitsForLock(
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

  /**
   * An uncommitted equal transition holds the Goal row (with its history row); the use case
   * loads the old state, waits for the row, and after the COMMIT must answer 200 and add nothing.
   */
  it.each([
    ['archive', false, true, 'archived'],
    ['restore', true, false, 'restored'],
  ] as const)(
    'two %ss: the loser waits for the winner, matches 0 rows, answers 200 with the current Goal and adds no version and no history row',
    async (kind, startArchived, endArchived, historyKind) => {
      const seeded = await seed(startArchived);
      const holder = await db().connect();
      let finished = false;
      try {
        await holder.query('BEGIN');
        await holder.query(
          `UPDATE app.goals SET archived_at = ${endArchived ? 'now()' : 'NULL'}, version = version + 1
           WHERE id = $1`,
          [seeded.goalId],
        );
        await holder.query(
          `INSERT INTO app.goal_transitions (workspace_id, goal_id, kind, occurred_at)
           VALUES ($1, $2, $3::app.goal_transition_kind, now())`,
          [seeded.workspaceId, seeded.goalId, historyKind],
        );
        const { rows } = await holder.query<{ pid: number }>(
          'SELECT pg_backend_pid() AS pid',
        );

        const loser = (
          kind === 'archive' ? app.archiveGoal : app.restoreGoal
        ).execute({ userId: seeded.id, goalId: seeded.goalId });
        let settled = false;
        void loser.then(
          () => (settled = true),
          () => (settled = true),
        );
        expect(
          await waitsForLock(rows[0]!.pid, () => settled),
          'the loser must wait for the Goal row lock',
        ).toBe(true);

        await holder.query('COMMIT');
        finished = true;

        await expect(loser).resolves.toMatchObject({
          archived: endArchived,
          version: 2,
        });
        expect((await goalRowsOf(seeded.projectId))[0]!.version).toBe(2);
        expect(await goalTransitionsOf(seeded.goalId)).toHaveLength(1);
      } finally {
        if (!finished) await holder.query('ROLLBACK');
        holder.release();
      }
    },
    20_000,
  );

  it('Archive racing Restore of one Goal: both answer 200, never stale_write, version + 1 and one history row per effective write, final state follows the last row', async () => {
    const seeded = await seed(false);

    const settled = await Promise.allSettled([
      app.archiveGoal.execute({ userId: seeded.id, goalId: seeded.goalId }),
      app.restoreGoal.execute({ userId: seeded.id, goalId: seeded.goalId }),
    ]);

    expect(settled.map((result) => result.status)).toEqual([
      'fulfilled',
      'fulfilled',
    ]);
    const history = await goalTransitionsOf(seeded.goalId);
    const [row] = await goalRowsOf(seeded.projectId);
    expect(history.length).toBeGreaterThanOrEqual(1);
    expect(row!.version).toBe(1 + history.length);
    expect(row!.archived_at !== null).toBe(history.at(-1)!.kind === 'archived');
  }, 20_000);
});
