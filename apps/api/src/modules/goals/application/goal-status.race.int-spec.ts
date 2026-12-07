import {
  cleanIdentity,
  closeIdentityDb,
  db,
} from '../../../../test/support/identity-fixtures.js';
import {
  goalRowsOf,
  goalTransitionsOf,
} from '../../../../test/support/goal-fixtures.js';
import {
  seedStatusGoal,
  waitsForLock,
} from '../../../../test/support/goal-status-race.js';
import {
  compileGoalsTestModule,
  type GoalsTestApp,
} from '../../../../test/support/goals-test-module.js';

describe('Complete / Reopen Goal against a concurrent transition of the same Goal (int, US-03-08-api AC-6, NFR-003 D30)', () => {
  let app: GoalsTestApp;

  beforeEach(async () => {
    app = await compileGoalsTestModule();
  });

  afterEach(async () => {
    await cleanIdentity();
    await app?.moduleRef.close();
  });

  afterAll(closeIdentityDb);

  /**
   * An uncommitted equal transition holds the Goal row (with its history row); the use case
   * loads the old state, waits for the row, and after the COMMIT must answer 200 and add nothing.
   */
  it.each([
    ['complete', 'completed', 'completed'],
    ['reopen', 'active', 'reopened'],
  ] as const)(
    'two %ss: the loser waits for the winner, matches 0 rows, answers 200 with the current Goal and adds no version and no history row',
    async (kind, endStatus, historyKind) => {
      const seeded = await seedStatusGoal(kind);
      const holder = await db().connect();
      let finished = false;
      try {
        await holder.query('BEGIN');
        await holder.query(
          `UPDATE app.goals SET status = $2::app.goal_status, version = version + 1 WHERE id = $1`,
          [seeded.goalId, endStatus],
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
          kind === 'complete' ? app.completeGoal : app.reopenGoal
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
          status: endStatus,
          progress: 100,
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

  it.each([
    ['complete', 'completed'],
    ['reopen', 'active'],
  ] as const)(
    'two simultaneous %ss: both answer 200, one version bump and one history row',
    async (kind, endStatus) => {
      const seeded = await seedStatusGoal(kind);
      const useCase = kind === 'complete' ? app.completeGoal : app.reopenGoal;
      const command = { userId: seeded.id, goalId: seeded.goalId };

      const settled = await Promise.allSettled([
        useCase.execute(command),
        useCase.execute(command),
      ]);

      expect(settled.map((result) => result.status)).toEqual([
        'fulfilled',
        'fulfilled',
      ]);
      const [row] = await goalRowsOf(seeded.projectId);
      expect(row).toMatchObject({ status: endStatus, version: 2 });
      expect(await goalTransitionsOf(seeded.goalId)).toHaveLength(1);
    },
    20_000,
  );

  it('Complete racing Reopen of one Goal: both answer 200, version + 1 and one history row per effective write, final status follows the last row', async () => {
    const seeded = await seedStatusGoal('complete');

    const settled = await Promise.allSettled([
      app.completeGoal.execute({ userId: seeded.id, goalId: seeded.goalId }),
      app.reopenGoal.execute({ userId: seeded.id, goalId: seeded.goalId }),
    ]);

    expect(settled.map((result) => result.status)).toEqual([
      'fulfilled',
      'fulfilled',
    ]);
    const history = await goalTransitionsOf(seeded.goalId);
    const [row] = await goalRowsOf(seeded.projectId);
    expect(history.length).toBeGreaterThanOrEqual(1);
    expect(row!.version).toBe(1 + history.length);
    expect(row!.status).toBe(
      history.at(-1)!.kind === 'completed' ? 'completed' : 'active',
    );
    expect(row!.progress).toBe(100);
  }, 20_000);
});
