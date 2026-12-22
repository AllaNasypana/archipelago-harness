import { prismaClientOf } from '../../../infrastructure/database/prisma-unit-of-work.js';
import {
  cleanIdentity,
  closeIdentityDb,
  db,
} from '../../../../test/support/identity-fixtures.js';
import {
  insertGoal,
  insertGoalTransition,
} from '../../../../test/support/goal-fixtures.js';
import {
  compileGoalsTestModule,
  type GoalsTestApp,
} from '../../../../test/support/goals-test-module.js';
import {
  createUserWithWorkspace,
  insertProject,
} from '../../../../test/support/project-fixtures.js';
import {
  WorkspaceAccessDeniedError,
  WorkspaceResourceNotFoundError,
} from '../../workspaces/contracts/index.js';
import {
  GoalArchivedError,
  GoalCompletedError,
  GoalNotActiveOnDateError,
  GoalProjectArchivedError,
} from '../domain/errors.js';

const CREATED = new Date('2026-03-01T00:00:00.000Z');
const UNKNOWN_ID = '0b1d6a52-8a6f-4c52-9b1a-2f7f2d0a1c99';
const LOCK_NOT_AVAILABLE = '55P03';

type Kind = 'completed' | 'reopened' | 'archived' | 'restored';

describe('GoalReferences on PostgreSQL (int, US-04-03-api AC-1..AC-5)', () => {
  let app: GoalsTestApp;

  beforeEach(async () => {
    app = await compileGoalsTestModule();
  });

  afterEach(async () => {
    await cleanIdentity();
    await app?.moduleRef.close();
  });

  afterAll(closeIdentityDb);

  async function seed(
    options: {
      goal?: Partial<Parameters<typeof insertGoal>[0]>;
      projectArchived?: boolean;
      timeZone?: string;
      history?: [Kind, string][];
    } = {},
  ) {
    const user = await createUserWithWorkspace({
      withTimeZone: options.timeZone === undefined,
    });
    if (options.timeZone !== undefined) {
      await db().query(
        `INSERT INTO app.workspace_time_zones (workspace_id, time_zone, effective_from_week)
         VALUES ($1, $2, '2000-01-03')`,
        [user.workspaceId, options.timeZone],
      );
    }
    const projectId = await insertProject({
      workspaceId: user.workspaceId,
      name: 'Health',
      nameKey: 'health',
      priority: 1,
      archived: options.projectArchived ?? false,
    });
    const goalId = await insertGoal({
      workspaceId: user.workspaceId,
      projectId,
      name: 'Run',
      nameKey: 'run',
      priority: 2,
      createdAt: CREATED,
      ...options.goal,
    });
    for (const [kind, iso] of options.history ?? []) {
      await insertGoalTransition({
        goalId,
        workspaceId: user.workspaceId,
        kind,
        occurredAt: new Date(iso),
      });
    }
    return {
      ...user,
      projectId,
      goalId,
      caller: { userId: user.id, workspaceId: user.workspaceId },
    };
  }

  type Seeded = Awaited<ReturnType<typeof seed>>;
  const forNew = (seeded: Seeded, date: string) =>
    app.unitOfWork.run((tx) =>
      app.goalReferences.lockForNew(
        { goalId: seeded.goalId, date, caller: seeded.caller },
        tx,
      ),
    );
  const forExisting = (seeded: Seeded, date: string | null) =>
    app.unitOfWork.run((tx) =>
      app.goalReferences.lockForExisting(
        { goalId: seeded.goalId, date, caller: seeded.caller },
        tx,
      ),
    );

  async function takenForUpdate(
    table: 'goals' | 'projects',
    id: string,
  ): Promise<boolean> {
    const other = await db().connect();
    try {
      await other.query('BEGIN');
      await other.query(
        `SELECT 1 FROM app.${table} WHERE id = $1 FOR UPDATE NOWAIT`,
        [id],
      );
      return false;
    } catch (error) {
      if ((error as { code?: string }).code === LOCK_NOT_AVAILABLE) return true;
      throw error;
    } finally {
      await other.query('ROLLBACK');
      other.release();
    }
  }

  describe('lockForNew', () => {
    it('answers { goalId, projectId } for an Active Goal on a date after its creation (AC-1, AC-2)', async () => {
      const seeded = await seed();

      await expect(forNew(seeded, '2026-03-10')).resolves.toEqual({
        goalId: seeded.goalId,
        projectId: seeded.projectId,
      });
    });

    it.each([
      [
        'a Completed Goal',
        { goal: { status: 'completed' as const, progress: 100 } },
        GoalCompletedError,
      ],
      ['an archived Goal', { goal: { archived: true } }, GoalArchivedError],
      [
        'a Goal of an archived Project',
        { projectArchived: true },
        GoalProjectArchivedError,
      ],
      [
        'an archived Goal of an archived Project: the Project reason wins',
        { projectArchived: true, goal: { archived: true } },
        GoalProjectArchivedError,
      ],
      [
        'a Completed archived Goal: the archived reason wins',
        {
          goal: { archived: true, status: 'completed' as const, progress: 100 },
        },
        GoalArchivedError,
      ],
    ])(
      'refuses %s with its own reason (AC-1)',
      async (_label, options, error) => {
        const seeded = await seed(options);

        await expect(forNew(seeded, '2026-03-10')).rejects.toBeInstanceOf(
          error,
        );
      },
    );

    it('accepts a date before the creation of the Goal without a history check, even with a gap in the history (AC-3)', async () => {
      const seeded = await seed({
        goal: { createdAt: new Date('2026-03-10T12:00:00.000Z') },
        history: [
          ['archived', '2026-03-01T00:00:00Z'],
          ['restored', '2026-03-02T00:00:00Z'],
        ],
      });

      await expect(forNew(seeded, '2026-03-05')).resolves.toMatchObject({
        goalId: seeded.goalId,
      });
    });

    it('refuses a Completed Goal on a date before creation: the current checks still apply (AC-3, AC-1)', async () => {
      const seeded = await seed({
        goal: {
          createdAt: new Date('2026-03-10T12:00:00.000Z'),
          status: 'completed',
          progress: 100,
        },
      });

      await expect(forNew(seeded, '2026-03-05')).rejects.toBeInstanceOf(
        GoalCompletedError,
      );
    });

    it('accepts the day of creation when the Goal was Active from creation (AC-2)', async () => {
      const seeded = await seed({
        goal: { createdAt: new Date('2026-03-10T12:00:00.000Z') },
      });

      await expect(forNew(seeded, '2026-03-10')).resolves.toMatchObject({
        goalId: seeded.goalId,
      });
    });

    it.each([
      [
        'an archive and a restore',
        [
          ['archived', '2026-03-05T00:00:00Z'],
          ['restored', '2026-03-12T00:00:00Z'],
        ],
      ],
      [
        'a Complete and a Reopen',
        [
          ['completed', '2026-03-05T00:00:00Z'],
          ['reopened', '2026-03-12T00:00:00Z'],
        ],
      ],
    ] as [string, [Kind, string][]][])(
      'refuses a date inside the gap of %s and accepts the days around it (AC-2)',
      async (_label, history) => {
        const seeded = await seed({ history });

        await expect(forNew(seeded, '2026-03-08')).rejects.toBeInstanceOf(
          GoalNotActiveOnDateError,
        );
        // The transition at the start of 03-05 makes that whole day part of the gap.
        await expect(forNew(seeded, '2026-03-05')).rejects.toBeInstanceOf(
          GoalNotActiveOnDateError,
        );
        await expect(forNew(seeded, '2026-03-04')).resolves.toBeDefined();
        await expect(forNew(seeded, '2026-03-12')).resolves.toBeDefined();
        await expect(forNew(seeded, '2026-03-13')).resolves.toBeDefined();
      },
    );

    it('a gap day right after the transition is refused, the day of a restore is accepted (AC-2)', async () => {
      const seeded = await seed({
        history: [
          ['archived', '2026-03-05T00:00:00Z'],
          ['restored', '2026-03-12T10:00:00Z'],
        ],
      });

      await expect(forNew(seeded, '2026-03-06')).rejects.toBeInstanceOf(
        GoalNotActiveOnDateError,
      );
      await expect(forNew(seeded, '2026-03-11')).rejects.toBeInstanceOf(
        GoalNotActiveOnDateError,
      );
      await expect(forNew(seeded, '2026-03-12')).resolves.toBeDefined();
    });

    it('reads the day in the timezone of the Workspace (Asia/Tokyo) (AC-2)', async () => {
      // Archived 2026-03-09T20:00Z = 2026-03-10 05:00 in Tokyo; restored a week later.
      const history: [Kind, string][] = [
        ['archived', '2026-03-09T20:00:00Z'],
        ['restored', '2026-03-17T00:00:00Z'],
      ];
      const tokyo = await seed({ timeZone: 'Asia/Tokyo', history });
      const utc = await seed({ history });

      // The Tokyo day 2026-03-10 started at 2026-03-09T15:00Z: Active until 20:00Z, so accepted.
      await expect(forNew(tokyo, '2026-03-10')).resolves.toBeDefined();
      await expect(forNew(tokyo, '2026-03-11')).rejects.toBeInstanceOf(
        GoalNotActiveOnDateError,
      );
      // The UTC day 2026-03-10 starts after the archive: refused.
      await expect(forNew(utc, '2026-03-10')).rejects.toBeInstanceOf(
        GoalNotActiveOnDateError,
      );
    });

    it('holds the Project and the Goal rows until the transaction ends (AC-5)', async () => {
      const seeded = await seed();
      let projectHeld = false;
      let goalHeld = false;

      await app.unitOfWork.run(async (tx) => {
        await app.goalReferences.lockForNew(
          { goalId: seeded.goalId, date: '2026-03-10', caller: seeded.caller },
          tx,
        );
        projectHeld = await takenForUpdate('projects', seeded.projectId);
        goalHeld = await takenForUpdate('goals', seeded.goalId);
      });

      expect(projectHeld, 'the Project row must be locked').toBe(true);
      expect(goalHeld, 'the Goal row must be locked').toBe(true);
      expect(await takenForUpdate('projects', seeded.projectId)).toBe(false);
      expect(await takenForUpdate('goals', seeded.goalId)).toBe(false);
    });

    it('answers 404 for an unknown Goal and takes no lock (AC-5)', async () => {
      const seeded = await seed();
      let projectHeld = true;

      await app.unitOfWork.run(async (tx) => {
        await expect(
          app.goalReferences.lockForNew(
            { goalId: UNKNOWN_ID, date: '2026-03-10', caller: seeded.caller },
            tx,
          ),
        ).rejects.toBeInstanceOf(WorkspaceResourceNotFoundError);
        projectHeld = await takenForUpdate('projects', seeded.projectId);
      });

      expect(projectHeld).toBe(false);
    });

    it('answers 403 for a Goal of another Workspace and takes no lock (AC-5)', async () => {
      const mine = await seed();
      const foreign = await seed();
      let projectHeld = true;
      let goalHeld = true;

      await app.unitOfWork.run(async (tx) => {
        const error = await app.goalReferences
          .lockForNew(
            { goalId: foreign.goalId, date: '2026-03-10', caller: mine.caller },
            tx,
          )
          .then(
            () => null,
            (reason: unknown) => reason,
          );
        expect(error).toBeInstanceOf(WorkspaceAccessDeniedError);
        expect(JSON.stringify(error)).not.toContain(foreign.goalId);
        expect((error as Error).message).not.toContain(foreign.goalId);
        projectHeld = await takenForUpdate('projects', foreign.projectId);
        goalHeld = await takenForUpdate('goals', foreign.goalId);
      });

      expect(projectHeld).toBe(false);
      expect(goalHeld).toBe(false);
    });
  });

  describe('lockForExisting', () => {
    it('refuses a Completed, non-archived Goal even on a date it was Active, before the date check (AC-3)', async () => {
      const seeded = await seed({
        goal: { status: 'completed', progress: 100 },
        history: [['completed', '2026-03-05T00:00:00Z']],
      });

      await expect(forExisting(seeded, '2026-03-04')).rejects.toBeInstanceOf(
        GoalCompletedError,
      );
    });

    it('refuses a Reopened Goal on a date it was Completed all day (AC-4)', async () => {
      const seeded = await seed({
        history: [
          ['completed', '2026-03-05T00:00:00Z'],
          ['reopened', '2026-03-12T00:00:00Z'],
        ],
      });

      await expect(forExisting(seeded, '2026-03-08')).rejects.toBeInstanceOf(
        GoalNotActiveOnDateError,
      );
    });

    it('accepts a Reopened Goal on a date it was Active (AC-4)', async () => {
      const seeded = await seed({
        history: [
          ['completed', '2026-03-05T00:00:00Z'],
          ['reopened', '2026-03-12T00:00:00Z'],
        ],
      });

      await expect(forExisting(seeded, '2026-03-04')).resolves.toEqual({
        goalId: seeded.goalId,
        projectId: seeded.projectId,
      });
    });

    it('accepts a date before creation of a Reopened Goal (AC-4)', async () => {
      const seeded = await seed({
        goal: { createdAt: new Date('2026-03-10T12:00:00.000Z') },
        history: [
          ['completed', '2026-03-11T00:00:00Z'],
          ['reopened', '2026-03-12T00:00:00Z'],
        ],
      });

      await expect(forExisting(seeded, '2026-03-05')).resolves.toBeDefined();
    });

    it('runs no date check for date null: an Active Goal with no Active day in its history is accepted (AC-4)', async () => {
      const seeded = await seed({
        goal: { createdAt: CREATED },
        history: [['archived', '2026-03-01T00:00:00Z']],
      });

      await expect(forExisting(seeded, '2026-03-10')).rejects.toBeInstanceOf(
        GoalNotActiveOnDateError,
      );
      await expect(forExisting(seeded, null)).resolves.toEqual({
        goalId: seeded.goalId,
        projectId: seeded.projectId,
      });
    });

    it.each([
      [
        'a Completed Goal',
        { goal: { status: 'completed' as const, progress: 100 } },
        GoalCompletedError,
      ],
      ['an archived Goal', { goal: { archived: true } }, GoalArchivedError],
      [
        'a Goal of an archived Project',
        { projectArchived: true },
        GoalProjectArchivedError,
      ],
      [
        'both archived: the Project reason wins',
        { projectArchived: true, goal: { archived: true } },
        GoalProjectArchivedError,
      ],
    ])(
      'refuses %s, also for date null (AC-4)',
      async (_label, options, error) => {
        const seeded = await seed(options);

        await expect(forExisting(seeded, '2026-03-10')).rejects.toBeInstanceOf(
          error,
        );
        await expect(forExisting(seeded, null)).rejects.toBeInstanceOf(error);
      },
    );

    it('answers 404 and 403 as lockForNew does (AC-5)', async () => {
      const mine = await seed();
      const foreign = await seed();

      await expect(
        app.unitOfWork.run((tx) =>
          app.goalReferences.lockForExisting(
            { goalId: UNKNOWN_ID, date: null, caller: mine.caller },
            tx,
          ),
        ),
      ).rejects.toBeInstanceOf(WorkspaceResourceNotFoundError);
      await expect(
        app.unitOfWork.run((tx) =>
          app.goalReferences.lockForExisting(
            { goalId: foreign.goalId, date: null, caller: mine.caller },
            tx,
          ),
        ),
      ).rejects.toBeInstanceOf(WorkspaceAccessDeniedError);
    });

    it('holds the Project and the Goal rows for date null as well (AC-5)', async () => {
      const seeded = await seed();
      let projectHeld = false;
      let goalHeld = false;

      await app.unitOfWork.run(async (tx) => {
        await app.goalReferences.lockForExisting(
          { goalId: seeded.goalId, date: null, caller: seeded.caller },
          tx,
        );
        projectHeld = await takenForUpdate('projects', seeded.projectId);
        goalHeld = await takenForUpdate('goals', seeded.goalId);
      });

      expect(projectHeld).toBe(true);
      expect(goalHeld).toBe(true);
    });
  });
  describe('refOf (US-04-16-api AC-5)', () => {
    const refOf = (seeded: Seeded, goalId = seeded.goalId) =>
      app.unitOfWork.run((tx) =>
        app.goalReferences.refOf({ goalId, caller: seeded.caller }, tx),
      );

    it.each([
      ['an archived Goal', { goal: { archived: true } }],
      [
        'a Completed Goal',
        { goal: { status: 'completed' as const, progress: 100 } },
      ],
      ['a Goal of an archived Project', { projectArchived: true }],
    ])('answers { goalId, projectId } for %s', async (_label, options) => {
      const seeded = await seed(options);

      await expect(refOf(seeded)).resolves.toEqual({
        goalId: seeded.goalId,
        projectId: seeded.projectId,
      });
    });

    it('does not wait for a transaction that holds the Goal FOR UPDATE (AC-5)', async () => {
      const seeded = await seed();
      const holder = await db().connect();
      try {
        await holder.query('BEGIN');
        await holder.query('SELECT 1 FROM app.goals WHERE id = $1 FOR UPDATE', [
          seeded.goalId,
        ]);

        await expect(
          app.unitOfWork.run(async (tx) => {
            await prismaClientOf(tx).$executeRawUnsafe(
              "SET LOCAL lock_timeout = '500ms'",
            );
            return app.goalReferences.refOf(
              { goalId: seeded.goalId, caller: seeded.caller },
              tx,
            );
          }),
        ).resolves.toEqual({
          goalId: seeded.goalId,
          projectId: seeded.projectId,
        });
      } finally {
        await holder.query('ROLLBACK');
        holder.release();
      }
    });

    it('answers 404 for an unknown Goal and 403 for another Workspace (AC-5)', async () => {
      const mine = await seed();
      const foreign = await seed();

      await expect(refOf(mine, UNKNOWN_ID)).rejects.toBeInstanceOf(
        WorkspaceResourceNotFoundError,
      );
      await expect(refOf(mine, foreign.goalId)).rejects.toBeInstanceOf(
        WorkspaceAccessDeniedError,
      );
    });
  });

  describe('eligibleForPlan (US-06-03-api AC-4)', () => {
    it('answers the Active, non-archived Goals of Active Projects with both priorities, and none of an archived Project or another Workspace (AC-4, BR-022)', async () => {
      const user = await createUserWithWorkspace();
      const stranger = await createUserWithWorkspace();
      const live = await insertProject({
        workspaceId: user.workspaceId,
        name: 'Health',
        nameKey: 'health',
        priority: 1,
      });
      const old = await insertProject({
        workspaceId: user.workspaceId,
        name: 'Old',
        nameKey: 'old',
        priority: 2,
        archived: true,
      });
      const foreign = await insertProject({
        workspaceId: stranger.workspaceId,
        name: 'Theirs',
        nameKey: 'theirs',
        priority: 2,
      });
      const run = await insertGoal({
        workspaceId: user.workspaceId,
        projectId: live,
        name: 'Run',
        nameKey: 'run',
        priority: 3,
      });
      await insertGoal({
        workspaceId: user.workspaceId,
        projectId: old,
        name: 'Legacy',
        nameKey: 'legacy',
        priority: 1,
      });
      await insertGoal({
        workspaceId: stranger.workspaceId,
        projectId: foreign,
        name: 'Theirs',
        nameKey: 'theirs',
        priority: 1,
      });

      const rows = await app.unitOfWork.run((tx) =>
        app.goalReferences.eligibleForPlan(
          {
            caller: { userId: user.id, workspaceId: user.workspaceId },
            take: 10,
            after: null,
          },
          tx,
        ),
      );

      expect(rows).toEqual([
        {
          goalId: run,
          name: 'Run',
          priority: 'P3',
          project: { id: live, name: 'Health', priority: 'P1' },
        },
      ]);
    });

    it('answers [] for a Workspace whose Projects are all archived (AC-4)', async () => {
      const user = await createUserWithWorkspace();
      const old = await insertProject({
        workspaceId: user.workspaceId,
        name: 'Old',
        nameKey: 'old',
        priority: 2,
        archived: true,
      });
      await insertGoal({
        workspaceId: user.workspaceId,
        projectId: old,
        name: 'Legacy',
        nameKey: 'legacy',
        priority: 1,
      });

      await expect(
        app.unitOfWork.run((tx) =>
          app.goalReferences.eligibleForPlan(
            {
              caller: { userId: user.id, workspaceId: user.workspaceId },
              take: 10,
              after: null,
            },
            tx,
          ),
        ),
      ).resolves.toEqual([]);
    });
  });

  describe('unarchivedOfProject (US-06-21-api AC-1, AC-4, AC-5)', () => {
    const unarchived = (seeded: Seeded, projectId = seeded.projectId) =>
      app.unitOfWork.run((tx) =>
        app.goalReferences.unarchivedOfProject(
          { projectId, caller: seeded.caller },
          tx,
        ),
      );

    it('answers the Active and Completed Goals of the Project, not the archived ones (AC-1)', async () => {
      const seeded = await seed();
      const completed = await insertGoal({
        workspaceId: seeded.workspaceId,
        projectId: seeded.projectId,
        name: 'Swim',
        nameKey: 'swim',
        priority: 2,
        status: 'completed',
        progress: 100,
      });
      await insertGoal({
        workspaceId: seeded.workspaceId,
        projectId: seeded.projectId,
        name: 'Old',
        nameKey: 'old',
        priority: 2,
        archived: true,
      });

      const read = await unarchived(seeded);

      expect(
        [...read].sort((a, b) => a.goalId.localeCompare(b.goalId)),
      ).toEqual(
        [
          { goalId: seeded.goalId, completed: false },
          { goalId: completed, completed: true },
        ].sort((a, b) => a.goalId.localeCompare(b.goalId)),
      );
    });

    it('answers [] for an archived Project even though its Goals are not archived (AC-4)', async () => {
      const seeded = await seed({ projectArchived: true });

      await expect(unarchived(seeded)).resolves.toEqual([]);
    });

    it('answers 404 for an unknown Project and 403 for another Workspace (AC-5)', async () => {
      const mine = await seed();
      const foreign = await seed();

      await expect(unarchived(mine, UNKNOWN_ID)).rejects.toBeInstanceOf(
        WorkspaceResourceNotFoundError,
      );
      await expect(unarchived(mine, foreign.projectId)).rejects.toBeInstanceOf(
        WorkspaceAccessDeniedError,
      );
    });
  });
});
