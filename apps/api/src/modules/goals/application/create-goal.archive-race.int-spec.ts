import {
  cleanIdentity,
  closeIdentityDb,
  db,
} from '../../../../test/support/identity-fixtures.js';
import { goalRowsOf } from '../../../../test/support/goal-fixtures.js';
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

describe('CreateGoal against a concurrent Archive (int, US-03-01-api AC-6, D-03-14)', () => {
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
    return { ...user, projectId };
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

  it('(a) create first: the Project lock of the create makes the Archive wait, then it archives a Project that has the Goal', async () => {
    const seeded = await seed();
    let archive: Promise<unknown> | undefined;
    let settled = false;
    let waiting = false;

    await app.unitOfWork.run(async (tx) => {
      // The create's own lock step, held while the Archive starts in its own transaction.
      await app.projectReferences.lockForNewChild(
        {
          projectId: seeded.projectId,
          caller: { userId: seeded.id, workspaceId: seeded.workspaceId },
        },
        tx,
      );
      await app.goals.create(
        {
          workspaceId: seeded.workspaceId,
          projectId: seeded.projectId,
          name: 'Run',
          nameKey: 'run',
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

    expect(waiting, 'the Archive must wait for the create lock').toBe(true);
    await expect(archive).resolves.toMatchObject({ status: 'archived' });
    expect((await projectRowOf(seeded.projectId))!.archived_at).not.toBeNull();
    expect(await goalRowsOf(seeded.projectId)).toHaveLength(1);
  }, 20_000);

  it('(b) Archive first: the create waits for the uncommitted Archive, then fails with GoalProjectArchivedError and no row', async () => {
    const seeded = await seed();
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

      const create = app.createGoal.execute({
        userId: seeded.id,
        projectId: seeded.projectId,
        name: 'Run',
        description: null,
        priority: 'P1',
        deadline: null,
      });
      let settled = false;
      void create.then(
        () => (settled = true),
        () => (settled = true),
      );

      expect(
        await waitsForLock(holderPid, () => settled),
        'the create must wait for the Archive row lock',
      ).toBe(true);

      await holder.query('COMMIT');
      finished = true;

      await expect(create).rejects.toBeInstanceOf(GoalProjectArchivedError);
      expect(await goalRowsOf(seeded.projectId)).toEqual([]);
    } finally {
      if (!finished) await holder.query('ROLLBACK');
      holder.release();
    }
  }, 20_000);
});
