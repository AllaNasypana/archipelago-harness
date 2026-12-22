import { FakeClock } from '../../../../test/support/fake-clock.js';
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
  projectRowOf,
} from '../../../../test/support/project-fixtures.js';
import { GoalProjectArchivedError } from '../domain/errors.js';

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const AT = new Date('2026-03-04T05:06:07.000Z');
/** After `AT`, so the cascade's history row sorts after the racing action's. */
const CASCADE_AT = new Date('2026-03-10T00:00:00.000Z');

describe('Archive / Restore Goal against a concurrent Archive Project (int, US-03-07-api AC-3, D-03-14)', () => {
  let app: GoalsTestApp;

  beforeEach(async () => {
    app = await compileGoalsTestModule({ clock: new FakeClock(CASCADE_AT) });
  });

  afterEach(async () => {
    await cleanIdentity();
    await app?.moduleRef.close();
  });

  afterAll(closeIdentityDb);

  async function seed(goalArchived: boolean) {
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
      archived: goalArchived,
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

  const cases = [
    ['archive', false, true, 'archived'],
    ['restore', true, true, 'restored'],
  ] as const;

  it.each(cases)(
    '(a) %s Goal first: its Project lock makes the Archive Project wait, the Goal commits, then the Project archives',
    async (kind, startArchived, endArchived, historyKind) => {
      const seeded = await seed(startArchived);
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
        await app.goals[kind](seeded.goalId, AT, tx);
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
      expect(
        (await projectRowOf(seeded.projectId))!.archived_at,
      ).not.toBeNull();
      expect(
        (await goalRowsOf(seeded.projectId))[0]!.archived_at !== null,
      ).toBe(endArchived);
      // Archive Goal first: skipped by the cascade (mark false). Restore Goal first: archived
      // by it, with the mark.
      expect((await goalRowsOf(seeded.projectId))[0]).toMatchObject({
        archived_with_project: kind === 'restore',
      });
      expect(
        (await goalTransitionsOf(seeded.goalId)).map((row) => row.kind),
      ).toEqual(kind === 'restore' ? [historyKind, 'archived'] : [historyKind]);
    },
    20_000,
  );

  it('(a) own Archive first, then Restore Project: the Goal archived on its own stays archived, no restored row', async () => {
    const seeded = await seed(false);
    await app.unitOfWork.run(async (tx) => {
      await app.projectReferences.lockOfChild(
        {
          projectId: seeded.projectId,
          caller: { userId: seeded.id, workspaceId: seeded.workspaceId },
        },
        tx,
      );
      await app.goals.archive(seeded.goalId, AT, tx);
    });
    await app.archiveProject.execute({
      userId: seeded.id,
      projectId: seeded.projectId,
    });

    await app.restoreProject.execute({
      userId: seeded.id,
      projectId: seeded.projectId,
    });

    expect((await goalRowsOf(seeded.projectId))[0]).toMatchObject({
      archived_with_project: false,
    });
    expect((await goalRowsOf(seeded.projectId))[0]!.archived_at).not.toBeNull();
    expect(
      (await goalTransitionsOf(seeded.goalId)).map((row) => row.kind),
    ).toEqual(['archived']);
  }, 20_000);

  it.each(cases)(
    '(b) Archive Project first: the %s Goal waits for the uncommitted Archive, then fails with GoalProjectArchivedError; Goal and history unchanged',
    async (kind, startArchived) => {
      const seeded = await seed(startArchived);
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

        const transition = (
          kind === 'archive' ? app.archiveGoal : app.restoreGoal
        ).execute({ userId: seeded.id, goalId: seeded.goalId });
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

        await expect(transition).rejects.toBeInstanceOf(
          GoalProjectArchivedError,
        );
        expect(await goalRowsOf(seeded.projectId)).toEqual(before);
        expect(await goalTransitionsOf(seeded.goalId)).toEqual([]);
      } finally {
        if (!finished) await holder.query('ROLLBACK');
        holder.release();
      }
    },
    20_000,
  );
});
