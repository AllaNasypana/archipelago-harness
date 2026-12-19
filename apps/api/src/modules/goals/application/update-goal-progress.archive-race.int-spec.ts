import { FakeClock } from '../../../../test/support/fake-clock.js';
import {
  goalRowsOf,
  progressEventsOf,
} from '../../../../test/support/goal-fixtures.js';
import {
  seedStatusGoal,
  waitsForLock,
} from '../../../../test/support/goal-status-race.js';
import {
  compileGoalsTestModule,
  type GoalsTestApp,
} from '../../../../test/support/goals-test-module.js';
import {
  cleanIdentity,
  closeIdentityDb,
  db,
} from '../../../../test/support/identity-fixtures.js';
import { projectRowOf } from '../../../../test/support/project-fixtures.js';
import {
  GoalArchivedError,
  GoalCompletedError,
  GoalProgressBelowFullError,
  GoalProjectArchivedError,
} from '../domain/errors.js';

const NOW = new Date('2026-01-07T09:30:00.123Z');

type Seeded = Awaited<ReturnType<typeof seedStatusGoal>>;
type Other = 'archive-project' | 'archive-goal' | 'complete-goal';

/** The other action's uncommitted write, as raw SQL on the holder's connection. */
const UNCOMMITTED: Record<Other, string> = {
  'archive-project':
    'UPDATE app.projects SET archived_at = now(), version = version + 1 WHERE id = $1',
  'archive-goal':
    'UPDATE app.goals SET archived_at = now(), version = version + 1 WHERE id = $1',
  'complete-goal':
    "UPDATE app.goals SET status = 'completed', version = version + 1 WHERE id = $1",
};

describe('UpdateGoalProgress against a concurrent Archive or Complete (int, US-05-03-api AC-5)', () => {
  let app: GoalsTestApp;

  beforeEach(async () => {
    app = await compileGoalsTestModule({ clock: new FakeClock(NOW) });
  });

  afterEach(async () => {
    await cleanIdentity();
    await app?.moduleRef.close();
  });

  afterAll(closeIdentityDb);

  const otherAction = (kind: Other, seeded: Seeded) => {
    const command = { userId: seeded.id, goalId: seeded.goalId };
    switch (kind) {
      case 'archive-project':
        return app.archiveProject.execute({
          userId: seeded.id,
          projectId: seeded.projectId,
        });
      case 'archive-goal':
        return app.archiveGoal.execute(command);
      case 'complete-goal':
        return app.completeGoal.execute(command);
    }
  };

  it.each<[Other]>([['archive-project'], ['archive-goal']])(
    '(a) update first, %s second: the action waits for the update locks, then runs on the committed progress',
    async (kind) => {
      const seeded = await seedStatusGoal('complete');
      let other: Promise<unknown> | undefined;
      let settled = false;
      let waiting = false;

      // The update's locks and writes, held by hand: Project SHARE lock, Goal row, Event.
      await app.unitOfWork.run(async (tx) => {
        await app.projectReferences.lockOfChild(
          {
            projectId: seeded.projectId,
            caller: { userId: seeded.id, workspaceId: seeded.workspaceId },
          },
          tx,
        );
        await app.goals.setProgress(
          {
            id: seeded.goalId,
            version: 1,
            previousProgress: 100,
            progress: 60,
          },
          tx,
        );
        await app.goals.appendProgressEvent(
          {
            workspaceId: seeded.workspaceId,
            goalId: seeded.goalId,
            previousProgress: 100,
            newProgress: 60,
            note: null,
            occurredAt: NOW,
          },
          tx,
        );
        other = otherAction(kind, seeded);
        void other.then(
          () => (settled = true),
          () => (settled = true),
        );
        waiting = await waitsForLock(0, () => settled);
        expect(settled, 'the action must still wait before the commit').toBe(
          false,
        );
      });

      expect(waiting, 'the action must wait for the update lock').toBe(true);
      await expect(other).resolves.toBeDefined();
      const [goal] = await goalRowsOf(seeded.projectId);
      expect(goal).toMatchObject({ progress: 60, status: 'active' });
      expect(goal!.archived_at !== null).toBe(kind !== 'complete-goal');
      expect(goal!.archived_with_project).toBe(kind === 'archive-project');
      expect((await projectRowOf(seeded.projectId))!.archived_at !== null).toBe(
        kind === 'archive-project',
      );
      expect(await progressEventsOf(seeded.goalId)).toHaveLength(1);
    },
    20_000,
  );

  it('(a) update first, Complete second: Complete waits, then is refused with GoalProgressBelowFullError (C2)', async () => {
    const seeded = await seedStatusGoal('complete');
    let other: Promise<unknown> | undefined;
    let settled = false;
    let waiting = false;

    await app.unitOfWork.run(async (tx) => {
      await app.projectReferences.lockOfChild(
        {
          projectId: seeded.projectId,
          caller: { userId: seeded.id, workspaceId: seeded.workspaceId },
        },
        tx,
      );
      await app.goals.setProgress(
        { id: seeded.goalId, version: 1, previousProgress: 100, progress: 60 },
        tx,
      );
      other = otherAction('complete-goal', seeded);
      void other.then(
        () => (settled = true),
        () => (settled = true),
      );
      waiting = await waitsForLock(0, () => settled);
      expect(settled, 'Complete must still wait before the commit').toBe(false);
    });

    expect(waiting, 'Complete must wait for the update lock').toBe(true);
    await expect(other).rejects.toBeInstanceOf(GoalProgressBelowFullError);
    expect((await goalRowsOf(seeded.projectId))[0]).toMatchObject({
      progress: 60,
      status: 'active',
      version: 2,
    });
  }, 20_000);

  it.each<[Other, new () => Error]>([
    ['archive-project', GoalProjectArchivedError],
    ['archive-goal', GoalArchivedError],
    ['complete-goal', GoalCompletedError],
  ])(
    '(b) %s first, uncommitted: the update waits, then is refused with that state; no Event, the Goal as the action left it',
    async (kind, expected) => {
      const seeded = await seedStatusGoal('complete');
      const holder = await db().connect();
      let finished = false;
      try {
        await holder.query('BEGIN');
        await holder.query(UNCOMMITTED[kind], [
          kind === 'archive-project' ? seeded.projectId : seeded.goalId,
        ]);
        const { rows } = await holder.query<{ pid: number }>(
          'SELECT pg_backend_pid() AS pid',
        );
        const afterAction = await holder.query(
          'SELECT progress, status, version FROM app.goals WHERE id = $1',
          [seeded.goalId],
        );

        const update = app.updateGoalProgress.execute({
          userId: seeded.id,
          goalId: seeded.goalId,
          progress: 60,
          note: null,
          version: 1,
        });
        let settled = false;
        void update.then(
          () => (settled = true),
          () => (settled = true),
        );

        expect(
          await waitsForLock(rows[0]!.pid, () => settled),
          'the update must wait for the uncommitted action',
        ).toBe(true);

        await holder.query('COMMIT');
        finished = true;

        await expect(update).rejects.toBeInstanceOf(expected);
        expect(await progressEventsOf(seeded.goalId)).toEqual([]);
        const [goal] = await goalRowsOf(seeded.projectId);
        expect(goal).toMatchObject({ progress: 100 });
        expect({
          progress: goal!.progress,
          status: goal!.status,
          version: goal!.version,
        }).toEqual(afterAction.rows[0]);
      } finally {
        if (!finished) await holder.query('ROLLBACK');
        holder.release();
      }
    },
    20_000,
  );
});
