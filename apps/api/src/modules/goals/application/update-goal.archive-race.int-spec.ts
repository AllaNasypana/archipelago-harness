import {
  cleanIdentity,
  closeIdentityDb,
  db,
} from '../../../../test/support/identity-fixtures.js';
import {
  goalRowsOf,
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

describe('UpdateGoal against a concurrent Archive Project (int, US-03-06-api AC-5, D-03-14)', () => {
  let app: GoalsTestApp;

  beforeEach(async () => {
    app = await compileGoalsTestModule();
  });

  afterEach(async () => {
    await cleanIdentity();
    await app?.moduleRef.close();
  });

  afterAll(closeIdentityDb);

  async function seed() {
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
    });
    return { ...user, projectId, goalId };
  }

  /** True once a backend other than `holderPid` waits for a lock; never a fixed sleep. */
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

  it('(a) edit first: its Project lock makes the Archive wait, the edit commits, then the Project archives', async () => {
    const seeded = await seed();
    let archive: Promise<unknown> | undefined;
    let settled = false;
    let waiting = false;

    await app.unitOfWork.run(async (tx) => {
      // The edit's own lock and write, held while the Archive starts in its own transaction.
      await app.projectReferences.lockOfChild(
        {
          projectId: seeded.projectId,
          caller: { userId: seeded.id, workspaceId: seeded.workspaceId },
        },
        tx,
      );
      await app.goals.update(
        {
          id: seeded.goalId,
          version: 1,
          name: 'Jog',
          nameKey: 'jog',
          description: null,
          priority: 'P1',
          deadline: null,
        },
        tx,
      );
      archive = app.archiveProject.execute({
        userId: seeded.id,
        projectId: seeded.projectId,
      });
      void archive.then(
        () => (settled = true),
        () => (settled = true),
      );
      waiting = await waitsForLock(0, () => settled);
      expect(settled, 'the Archive must still wait before the commit').toBe(
        false,
      );
    });

    expect(waiting, 'the Archive must wait for the edit lock').toBe(true);
    await expect(archive).resolves.toMatchObject({ status: 'archived' });
    expect((await projectRowOf(seeded.projectId))!.archived_at).not.toBeNull();
    expect(await goalRowsOf(seeded.projectId)).toMatchObject([
      {
        name: 'Jog',
        version: 3,
        archived_with_project: true,
      },
    ]);
    expect((await goalRowsOf(seeded.projectId))[0]!.archived_at).not.toBeNull();
  }, 20_000);

  it('(b) Archive first: the edit waits for the uncommitted Archive, then fails with GoalProjectArchivedError and the Goal is unchanged', async () => {
    const seeded = await seed();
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
      const holderPid = rows[0]!.pid;

      const edit = app.updateGoal.execute({
        userId: seeded.id,
        goalId: seeded.goalId,
        name: 'Jog',
        description: null,
        priority: 'P1',
        deadline: null,
        version: 1,
      });
      let settled = false;
      void edit.then(
        () => (settled = true),
        () => (settled = true),
      );

      expect(
        await waitsForLock(holderPid, () => settled),
        'the edit must wait for the Archive row lock',
      ).toBe(true);

      await holder.query('COMMIT');
      finished = true;

      await expect(edit).rejects.toBeInstanceOf(GoalProjectArchivedError);
      expect(await goalRowsOf(seeded.projectId)).toEqual(before);
    } finally {
      if (!finished) await holder.query('ROLLBACK');
      holder.release();
    }
  }, 20_000);

  it('(c) edit after the cascade: the edit waits for the Project UPDATE, then fails with GoalProjectArchivedError and the Goal stays as the cascade wrote it', async () => {
    const seeded = await seed();
    const realArchive = app.goalArchiving.archiveWithProject.bind(
      app.goalArchiving,
    );
    let release: () => void = () => undefined;
    const gate = new Promise<void>((resolve) => (release = resolve));
    let reached: () => void = () => undefined;
    const atGoalHalf = new Promise<void>((resolve) => (reached = resolve));
    // The workflow holds its transaction after the Project UPDATE until the edit queues.
    Object.assign(app.goalArchiving, {
      archiveWithProject: async (...args: Parameters<typeof realArchive>) => {
        reached();
        await gate;
        return realArchive(...args);
      },
    });

    const archive = app.archiveProject.execute({
      userId: seeded.id,
      projectId: seeded.projectId,
    });
    void archive.catch(() => undefined);
    await Promise.race([
      atGoalHalf,
      archive.then(
        () => undefined,
        () => undefined,
      ),
    ]);
    const edit = app.updateGoal.execute({
      userId: seeded.id,
      goalId: seeded.goalId,
      name: 'Jog',
      description: null,
      priority: 'P1',
      deadline: null,
      version: 1,
    });
    let settled = false;
    void edit.then(
      () => (settled = true),
      () => (settled = true),
    );
    const waiting = await waitsForLock(0, () => settled);
    release();

    expect(waiting, 'the edit must wait for the Project UPDATE').toBe(true);
    await expect(archive).resolves.toMatchObject({ status: 'archived' });
    await expect(edit).rejects.toBeInstanceOf(GoalProjectArchivedError);
    expect(await goalRowsOf(seeded.projectId)).toMatchObject([
      { name: 'Run', version: 2, archived_with_project: true },
    ]);
  }, 20_000);
});
