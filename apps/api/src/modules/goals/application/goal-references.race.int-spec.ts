import {
  cleanIdentity,
  closeIdentityDb,
  db,
} from '../../../../test/support/identity-fixtures.js';
import { insertGoal } from '../../../../test/support/goal-fixtures.js';
import { waitsForLock } from '../../../../test/support/goal-status-race.js';
import {
  compileGoalsTestModule,
  type GoalsTestApp,
} from '../../../../test/support/goals-test-module.js';
import {
  createUserWithWorkspace,
  insertProject,
  projectRowOf,
} from '../../../../test/support/project-fixtures.js';
import {
  GoalArchivedError,
  GoalCompletedError,
  GoalProjectArchivedError,
} from '../domain/errors.js';
import { goalRowsOf } from '../../../../test/support/goal-fixtures.js';

const DATE = '2026-03-10';
const CREATED = new Date('2026-03-01T00:00:00.000Z');

type Competitor = 'archiveProject' | 'archiveGoal' | 'completeGoal';

describe('GoalReferences against concurrent Archive Project, Archive Goal and Complete Goal (int, US-04-03-api AC-5, NFR-003, D-02-02 §13.7)', () => {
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
      progress: 100,
      createdAt: CREATED,
    });
    return {
      ...user,
      projectId,
      goalId,
      caller: { userId: user.id, workspaceId: user.workspaceId },
    };
  }
  type Seeded = Awaited<ReturnType<typeof seed>>;

  const competitor = (kind: Competitor, seeded: Seeded) => {
    if (kind === 'archiveProject')
      return app.archiveProject.execute({
        userId: seeded.id,
        projectId: seeded.projectId,
      });
    const command = { userId: seeded.id, goalId: seeded.goalId };
    return kind === 'archiveGoal'
      ? app.archiveGoal.execute(command)
      : app.completeGoal.execute(command);
  };

  /** The competing change, written and left uncommitted on a held connection. */
  const uncommitted = (kind: Competitor, seeded: Seeded) =>
    kind === 'archiveProject'
      ? [
          'UPDATE app.projects SET archived_at = now(), version = version + 1 WHERE id = $1',
          seeded.projectId,
        ]
      : kind === 'archiveGoal'
        ? [
            'UPDATE app.goals SET archived_at = now(), version = version + 1 WHERE id = $1',
            seeded.goalId,
          ]
        : [
            `UPDATE app.goals SET status = 'completed', version = version + 1 WHERE id = $1`,
            seeded.goalId,
          ];

  const afterWinner: [Competitor, new () => Error][] = [
    ['archiveProject', GoalProjectArchivedError],
    ['archiveGoal', GoalArchivedError],
    ['completeGoal', GoalCompletedError],
  ];

  it.each(['archiveProject', 'archiveGoal', 'completeGoal'] as const)(
    '(a) the check first: %s waits for its locks until the transaction ends, then commits (AC-5)',
    async (kind) => {
      const seeded = await seed();
      let rival: Promise<unknown> | undefined;
      let settled = false;
      let waiting = false;

      await app.unitOfWork.run(async (tx) => {
        await app.goalReferences.lockForNew(
          { goalId: seeded.goalId, date: DATE, caller: seeded.caller },
          tx,
        );
        rival = competitor(kind, seeded);
        void rival.then(
          () => (settled = true),
          () => (settled = true),
        );
        waiting = await waitsForLock(0, () => settled);
        expect(
          settled,
          'the competing change must still wait before the commit',
        ).toBe(false);
      });

      expect(waiting, 'the competing change must wait for the check').toBe(
        true,
      );
      await expect(rival).resolves.toBeDefined();
      if (kind === 'archiveProject')
        expect(
          (await projectRowOf(seeded.projectId))!.archived_at,
        ).not.toBeNull();
      if (kind === 'archiveGoal')
        expect(
          (await goalRowsOf(seeded.projectId))[0]!.archived_at,
        ).not.toBeNull();
      if (kind === 'completeGoal')
        expect((await goalRowsOf(seeded.projectId))[0]!.status).toBe(
          'completed',
        );
    },
    20_000,
  );

  it.each(afterWinner)(
    '(b) %s first: the check waits for the uncommitted change, then sees it and refuses for a new Contribution (AC-5)',
    async (kind, error) => {
      const seeded = await seed();
      const holder = await db().connect();
      let finished = false;
      try {
        await holder.query('BEGIN');
        const [sql, id] = uncommitted(kind, seeded) as [string, string];
        await holder.query(sql, [id]);
        const { rows } = await holder.query<{ pid: number }>(
          'SELECT pg_backend_pid() AS pid',
        );

        const check = app.unitOfWork.run((tx) =>
          app.goalReferences.lockForNew(
            { goalId: seeded.goalId, date: DATE, caller: seeded.caller },
            tx,
          ),
        );
        let settled = false;
        void check.then(
          () => (settled = true),
          () => (settled = true),
        );
        expect(
          await waitsForLock(rows[0]!.pid, () => settled),
          'the check must wait for the uncommitted change',
        ).toBe(true);

        await holder.query('COMMIT');
        finished = true;

        await expect(check).rejects.toBeInstanceOf(error);
      } finally {
        if (!finished) await holder.query('ROLLBACK');
        holder.release();
      }
    },
    20_000,
  );

  it.each([
    ['archiveProject', GoalProjectArchivedError],
    ['archiveGoal', GoalArchivedError],
  ] as const)(
    '(b) %s first: an existing Contribution is refused as well (AC-5, AC-4)',
    async (kind, error) => {
      const seeded = await seed();
      const holder = await db().connect();
      let finished = false;
      try {
        await holder.query('BEGIN');
        const [sql, id] = uncommitted(kind, seeded) as [string, string];
        await holder.query(sql, [id]);
        const { rows } = await holder.query<{ pid: number }>(
          'SELECT pg_backend_pid() AS pid',
        );
        const check = app.unitOfWork.run((tx) =>
          app.goalReferences.lockForExisting(
            { goalId: seeded.goalId, date: null, caller: seeded.caller },
            tx,
          ),
        );
        let settled = false;
        void check.then(
          () => (settled = true),
          () => (settled = true),
        );
        expect(await waitsForLock(rows[0]!.pid, () => settled)).toBe(true);

        await holder.query('COMMIT');
        finished = true;

        await expect(check).rejects.toBeInstanceOf(error);
      } finally {
        if (!finished) await holder.query('ROLLBACK');
        holder.release();
      }
    },
    20_000,
  );

  it('(b) Complete Goal first: an existing Contribution is still accepted (Completed is allowed) (AC-5, AC-4)', async () => {
    const seeded = await seed();
    const holder = await db().connect();
    let finished = false;
    try {
      await holder.query('BEGIN');
      const [sql, id] = uncommitted('completeGoal', seeded) as [string, string];
      await holder.query(sql, [id]);
      const { rows } = await holder.query<{ pid: number }>(
        'SELECT pg_backend_pid() AS pid',
      );
      const check = app.unitOfWork.run((tx) =>
        app.goalReferences.lockForExisting(
          { goalId: seeded.goalId, date: null, caller: seeded.caller },
          tx,
        ),
      );
      let settled = false;
      void check.then(
        () => (settled = true),
        () => (settled = true),
      );
      expect(await waitsForLock(rows[0]!.pid, () => settled)).toBe(true);

      await holder.query('COMMIT');
      finished = true;

      await expect(check).resolves.toEqual({
        goalId: seeded.goalId,
        projectId: seeded.projectId,
      });
    } finally {
      if (!finished) await holder.query('ROLLBACK');
      holder.release();
    }
  }, 20_000);
});
