import { FakeClock } from '../../../../test/support/fake-clock.js';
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
import { projectRowOf } from '../../../../test/support/project-fixtures.js';
import { GoalProjectArchivedError } from '../domain/errors.js';

const AT = new Date('2026-03-04T05:06:07.000Z');
/** After `AT`, so the cascade's history row sorts after the racing action's. */
const CASCADE_AT = new Date('2026-03-10T00:00:00.000Z');

describe('Complete Goal against a concurrent Archive Project (int, US-03-08-api AC-6, D-03-14)', () => {
  let app: GoalsTestApp;
  let clock: FakeClock;

  beforeEach(async () => {
    clock = new FakeClock(CASCADE_AT);
    app = await compileGoalsTestModule({ clock });
  });

  afterEach(async () => {
    await cleanIdentity();
    await app?.moduleRef.close();
  });

  afterAll(closeIdentityDb);

  it('(a) complete first: its Project lock makes the Archive Project wait, the Goal changes and commits, then the Project archives', async () => {
    const seeded = await seedStatusGoal('complete');
    let archiveProject: Promise<unknown> | undefined;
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
      await app.goals.complete(seeded.goalId, AT, tx);
      archiveProject = app.archiveProject.execute({
        userId: seeded.id,
        projectId: seeded.projectId,
      });
      void archiveProject.then(
        () => (settled = true),
        () => (settled = true),
      );
      waiting = await waitsForLock(0, () => settled);
      expect(
        settled,
        'the Archive Project must still wait before the commit',
      ).toBe(false);
    });

    expect(waiting, 'the Archive Project must wait for the Goal lock').toBe(
      true,
    );
    await expect(archiveProject).resolves.toMatchObject({
      status: 'archived',
    });
    expect((await projectRowOf(seeded.projectId))!.archived_at).not.toBeNull();
    expect((await goalRowsOf(seeded.projectId))[0]).toMatchObject({
      status: 'completed',
      archived_with_project: true,
    });
    expect((await goalRowsOf(seeded.projectId))[0]!.archived_at).toEqual(
      CASCADE_AT,
    );
    expect(
      (await goalTransitionsOf(seeded.goalId)).map((row) => row.kind),
    ).toEqual(['completed', 'archived']);
  }, 20_000);

  it('(c) clock after lock: the Archive Project reads its instant only after the complete committed, so the Project and the cascade are later than the complete', async () => {
    const seeded = await seedStatusGoal('complete');
    const first = new Date('2026-03-04T05:06:07.000Z');
    const second = new Date('2026-03-05T05:06:07.000Z');
    clock.set(first);
    let archiveProject: Promise<unknown> | undefined;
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
      await app.goals.complete(seeded.goalId, clock.now(), tx);
      archiveProject = app.archiveProject.execute({
        userId: seeded.id,
        projectId: seeded.projectId,
      });
      void archiveProject.then(
        () => (settled = true),
        () => (settled = true),
      );
      waiting = await waitsForLock(0, () => settled);
      clock.set(second);
    });

    expect(waiting, 'the Archive Project must wait for the Goal lock').toBe(
      true,
    );
    await expect(archiveProject).resolves.toMatchObject({
      status: 'archived',
    });
    expect((await projectRowOf(seeded.projectId))!.archived_at).toEqual(second);
    const transitions = await goalTransitionsOf(seeded.goalId);
    expect(transitions.map((row) => [row.kind, row.occurred_at])).toEqual([
      ['completed', first],
      ['archived', second],
    ]);
  }, 20_000);

  it('(b) Archive Project first: the complete waits for the uncommitted Archive, then fails with GoalProjectArchivedError; Goal and history unchanged', async () => {
    const seeded = await seedStatusGoal('complete');
    const before = await goalRowsOf(seeded.projectId);
    const holder = await db().connect();
    let finished = false;
    try {
      await holder.query('BEGIN');
      await holder.query(
        'UPDATE app.projects SET archived_at = now(), version = version + 1 WHERE id = $1',
        [seeded.projectId],
      );
      const { rows } = await holder.query<{ pid: number }>(
        'SELECT pg_backend_pid() AS pid',
      );

      const transition = app.completeGoal.execute({
        userId: seeded.id,
        goalId: seeded.goalId,
      });
      let settled = false;
      void transition.then(
        () => (settled = true),
        () => (settled = true),
      );

      expect(
        await waitsForLock(rows[0]!.pid, () => settled),
        'the transition must wait for the Archive Project row lock',
      ).toBe(true);

      await holder.query('COMMIT');
      finished = true;

      await expect(transition).rejects.toBeInstanceOf(GoalProjectArchivedError);
      expect(await goalRowsOf(seeded.projectId)).toEqual(before);
      expect(await goalTransitionsOf(seeded.goalId)).toEqual([]);
    } finally {
      if (!finished) await holder.query('ROLLBACK');
      holder.release();
    }
  }, 20_000);
});
