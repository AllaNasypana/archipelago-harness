import type { TransactionContext } from '../../../common/unit-of-work.js';
import { FakeClock } from '../../../../test/support/fake-clock.js';
import {
  goalRowsOf,
  insertGoal,
} from '../../../../test/support/goal-fixtures.js';
import { waitsForLock } from '../../../../test/support/goal-status-race.js';
import {
  compileGoalsTestModule,
  type GoalsTestApp,
} from '../../../../test/support/goals-test-module.js';
import {
  cleanIdentity,
  closeIdentityDb,
  db,
} from '../../../../test/support/identity-fixtures.js';
import {
  createUserWithWorkspace,
  insertProject,
  projectRowOf,
} from '../../../../test/support/project-fixtures.js';
import {
  finalizeWeek,
  weekRowsOf,
} from '../../../../test/support/week-fixtures.js';
import { planRowsOf } from '../../../../test/support/weekly-plan-fixtures.js';
import { WeekFinalizedError, WeekLock } from '../../weeks/contracts/index.js';
import { PrismaWeekRepository } from '../../weeks/infrastructure/prisma-week-repository.js';
import { CallerWorkspace } from '../../workspaces/application/caller-workspace.js';
import {
  PlanGoalsNotEligibleError,
  StalePlanWriteError,
} from '../domain/errors.js';
import { PrismaWeeklyPlanRepository } from '../infrastructure/prisma-weekly-plan-repository.js';
import { ConfirmFirstPlan } from './confirm-first-plan.js';
import { PlanningRange } from './planning-range.js';
import { SavePlanChanges } from './save-plan-changes.js';
import { WeeklyPlanAssembler } from './weekly-plan-assembler.js';

const NOW = new Date('2026-03-18T12:00:00.123Z');
const W = '2026-03-16';
const W1 = '2026-03-23';

type Change = 'finalize' | 'archiveProject' | 'archiveGoal' | 'completeGoal';
type GoalChange = Exclude<Change, 'finalize'>;
const CHANGES: Change[] = [
  'finalize',
  'archiveProject',
  'archiveGoal',
  'completeGoal',
];
const GOAL_CHANGES: GoalChange[] = [
  'archiveProject',
  'archiveGoal',
  'completeGoal',
];
const REASON = {
  archiveProject: 'project_archived',
  archiveGoal: 'goal_archived',
  completeGoal: 'goal_completed',
} as const;
/** The live flag of the Goal row the response shows once the change is in. */
const FLAG = {
  archiveProject: (row: { project: { archived: boolean } }) =>
    row.project.archived,
  archiveGoal: (row: { archived: boolean }) => row.archived,
  completeGoal: (row: { completed: boolean }) => row.completed,
} as const;

/** `addVersion` waits for `release` after the plan, week and Goal locks are taken. */
class PausedPlans extends PrismaWeeklyPlanRepository {
  readonly entered: Promise<void>;
  private enter!: () => void;
  private release!: () => void;
  private readonly released: Promise<void>;

  constructor() {
    super();
    this.entered = new Promise((resolve) => (this.enter = resolve));
    this.released = new Promise((resolve) => (this.release = resolve));
  }

  proceed() {
    this.release();
  }

  override async addVersion(
    input: Parameters<PrismaWeeklyPlanRepository['addVersion']>[0],
    tx: TransactionContext,
  ) {
    this.enter();
    await this.released;
    return super.addVersion(input, tx);
  }
}

describe('SavePlanChanges against a concurrent save, finalization, Archive Project, Archive Goal and Complete Goal (int race, US-06-07-api AC-4, AC-5, AC-6, NFR-003)', () => {
  let app: GoalsTestApp;
  let clock: FakeClock;

  beforeEach(async () => {
    clock = new FakeClock(NOW);
    app = await compileGoalsTestModule({ clock });
  });

  afterEach(async () => {
    await cleanIdentity();
    await app?.moduleRef.close();
  });

  afterAll(closeIdentityDb);

  const partsOf = (
    plans = new PrismaWeeklyPlanRepository(),
  ): ConstructorParameters<typeof SavePlanChanges> => [
    app.unitOfWork,
    new CallerWorkspace(app.workspaces),
    app.goalReferences,
    new WeekLock(new PrismaWeekRepository()),
    plans,
    clock,
    new WeeklyPlanAssembler(app.weekCalendar, app.goalReferences),
    app.weekCalendar,
    new PlanningRange(app.weekCalendar),
  ];
  const saverOf = (plans?: PrismaWeeklyPlanRepository) =>
    new SavePlanChanges(...partsOf(plans));

  /** W v1 = [G0], W1 v1 = [G0, G]; G is Active at progress 100 in Project P, G0 in another. */
  async function seed() {
    const user = await createUserWithWorkspace();
    const projectId = await insertProject({
      workspaceId: user.workspaceId,
      name: 'Health',
      nameKey: 'health',
      priority: 1,
    });
    const otherProjectId = await insertProject({
      workspaceId: user.workspaceId,
      name: 'Work',
      nameKey: 'work',
      priority: 1,
    });
    const goalId = await insertGoal({
      workspaceId: user.workspaceId,
      projectId,
      name: 'Run',
      nameKey: 'run',
      priority: 2,
      progress: 100,
    });
    const otherGoalId = await insertGoal({
      workspaceId: user.workspaceId,
      projectId: otherProjectId,
      name: 'Write',
      nameKey: 'write',
      priority: 2,
    });
    const confirm = new ConfirmFirstPlan(...partsOf());
    await confirm.execute({
      userId: user.id,
      week: W,
      goals: [{ goalId: otherGoalId, plannedAttention: 40 }],
    });
    await confirm.execute({
      userId: user.id,
      week: W1,
      goals: [
        { goalId: otherGoalId, plannedAttention: 40 },
        { goalId, plannedAttention: 30 },
      ],
    });
    return { ...user, projectId, goalId, otherGoalId };
  }
  type Seeded = Awaited<ReturnType<typeof seed>>;

  /** On W `[G0, G]` with G newly added; on W1 G0's allocation changed, G retained. */
  const saveW = (seeded: Seeded, plans?: PrismaWeeklyPlanRepository) =>
    saverOf(plans).execute({
      userId: seeded.id,
      week: W,
      version: 1,
      goals: [
        { goalId: seeded.otherGoalId, plannedAttention: 40 },
        { goalId: seeded.goalId, plannedAttention: 30 },
      ],
    });
  const saveW1 = (seeded: Seeded) =>
    saverOf().execute({
      userId: seeded.id,
      week: W1,
      version: 1,
      goals: [
        { goalId: seeded.otherGoalId, plannedAttention: 50 },
        { goalId: seeded.goalId, plannedAttention: 30 },
      ],
    });

  /** The change through its own use case or statement, on its own connection. */
  const change = (kind: Change, seeded: Seeded): Promise<unknown> => {
    if (kind === 'finalize') return finalizeWeek(seeded.workspaceId, W);
    if (kind === 'archiveProject')
      return app.archiveProject.execute({
        userId: seeded.id,
        projectId: seeded.projectId,
      });
    const target = { userId: seeded.id, goalId: seeded.goalId };
    return kind === 'archiveGoal'
      ? app.archiveGoal.execute(target)
      : app.completeGoal.execute(target);
  };

  /** The same change written and left uncommitted on a held connection. */
  const uncommitted = (
    kind: Change,
    seeded: Seeded,
    week = W,
  ): [string, string[]] =>
    kind === 'finalize'
      ? [
          'UPDATE app.weeks SET finalized_at = now() WHERE workspace_id = $1 AND week_start = $2::date',
          [seeded.workspaceId, week],
        ]
      : kind === 'archiveProject'
        ? [
            'UPDATE app.projects SET archived_at = now(), version = version + 1 WHERE id = $1',
            [seeded.projectId],
          ]
        : kind === 'archiveGoal'
          ? [
              'UPDATE app.goals SET archived_at = now(), version = version + 1 WHERE id = $1',
              [seeded.goalId],
            ]
          : [
              `UPDATE app.goals SET status = 'completed', version = version + 1 WHERE id = $1`,
              [seeded.goalId],
            ];

  async function expectChanged(kind: Change, seeded: Seeded) {
    if (kind === 'finalize')
      expect(await weekRowsOf(seeded.workspaceId)).toEqual([
        { week_start: W, finalized: true },
        { week_start: W1, finalized: false },
      ]);
    if (kind === 'archiveProject')
      expect(
        (await projectRowOf(seeded.projectId))!.archived_at,
      ).not.toBeNull();
    if (kind === 'archiveGoal')
      expect(
        (await goalRowsOf(seeded.projectId))[0]!.archived_at,
      ).not.toBeNull();
    if (kind === 'completeGoal')
      expect((await goalRowsOf(seeded.projectId))[0]!.status).toBe('completed');
  }

  it('(1) two saves of one version: the second waits for the plan row, then is refused StalePlanWriteError; one v2 is stored (AC-4, NFR-003)', async () => {
    const seeded = await seed();
    const plans = new PausedPlans();
    const first = saveW(seeded, plans);
    await plans.entered;

    let settled = false;
    const second = saveW(seeded).then(
      () => 'resolved',
      (reason: unknown) => reason,
    );
    void second.then(() => (settled = true));
    expect(
      await waitsForLock(0, () => settled),
      'the second save must wait for the plan row',
    ).toBe(true);
    expect(settled).toBe(false);

    plans.proceed();

    await expect(first).resolves.toMatchObject({ plan: { version: 2 } });
    expect(await second).toBeInstanceOf(StalePlanWriteError);
    const rows = await planRowsOf(seeded.workspaceId);
    expect(rows.plans).toEqual([
      { week_start: W, version: 2 },
      { week_start: W1, version: 1 },
    ]);
    expect(rows.versions.filter((v) => v.week_start === W)).toHaveLength(2);
  }, 20_000);

  it.each(CHANGES)(
    '(2) the save of a newly added Goal first: %s waits for its locks; the save resolves v2 with G in its state at the read, then the change commits (AC-5, AC-6)',
    async (kind) => {
      const seeded = await seed();
      const plans = new PausedPlans();
      const saving = saveW(seeded, plans);
      await plans.entered;

      let settled = false;
      const rival = change(kind, seeded);
      void rival.then(
        () => (settled = true),
        () => (settled = true),
      );
      const waiting = await waitsForLock(0, () => settled);
      expect(settled, 'the change must wait before the save commits').toBe(
        false,
      );
      expect(waiting, 'the change must wait for the save').toBe(true);

      plans.proceed();

      const saved = await saving;
      expect(saved.plan?.version).toBe(2);
      expect(saved.plan?.goals.map((row) => row.goalId)).toEqual([
        seeded.otherGoalId,
        seeded.goalId,
      ]);
      expect(saved.plan?.goals[1]).toMatchObject({
        archived: false,
        completed: false,
        project: { archived: false },
      });
      await expect(rival).resolves.not.toThrow();
      expect(
        (await planRowsOf(seeded.workspaceId)).versions.filter(
          (v) => v.week_start === W,
        ),
      ).toHaveLength(2);
      await expectChanged(kind, seeded);
    },
    20_000,
  );

  it.each(CHANGES)(
    '(3) %s first: the save of a newly added Goal waits for the uncommitted change, then is refused and stores nothing (AC-5, AC-6)',
    async (kind) => {
      const seeded = await seed();
      const snapshot = await planRowsOf(seeded.workspaceId);
      const holder = await db().connect();
      let finished = false;
      try {
        await holder.query('BEGIN');
        const [sql, values] = uncommitted(kind, seeded);
        await holder.query(sql, values);
        const { rows } = await holder.query<{ pid: number }>(
          'SELECT pg_backend_pid() AS pid',
        );

        const saving = saveW(seeded);
        let settled = false;
        void saving.then(
          () => (settled = true),
          () => (settled = true),
        );
        expect(
          await waitsForLock(rows[0]!.pid, () => settled),
          'the save must wait for the uncommitted change',
        ).toBe(true);
        expect(settled).toBe(false);

        await holder.query('COMMIT');
        finished = true;

        const error = await saving.then(
          () => 'resolved',
          (reason: unknown) => reason,
        );
        if (kind === 'finalize') {
          expect(error).toBeInstanceOf(WeekFinalizedError);
        } else {
          expect(error).toBeInstanceOf(PlanGoalsNotEligibleError);
          expect((error as PlanGoalsNotEligibleError).goals).toEqual([
            { index: 1, reason: REASON[kind] },
          ]);
        }
        expect(await planRowsOf(seeded.workspaceId)).toEqual(snapshot);
      } finally {
        if (!finished) await holder.query('ROLLBACK');
        holder.release();
      }
    },
    20_000,
  );

  it.each(GOAL_CHANGES)(
    '(4) %s first on a retained Goal: the save waits for the uncommitted change, then resolves v2 holding G with its changed state (AC-5)',
    async (kind) => {
      const seeded = await seed();
      const holder = await db().connect();
      let finished = false;
      try {
        await holder.query('BEGIN');
        const [sql, values] = uncommitted(kind, seeded);
        await holder.query(sql, values);
        const { rows } = await holder.query<{ pid: number }>(
          'SELECT pg_backend_pid() AS pid',
        );

        const saving = saveW1(seeded);
        let settled = false;
        void saving.then(
          () => (settled = true),
          () => (settled = true),
        );
        expect(
          await waitsForLock(rows[0]!.pid, () => settled),
          'the save must wait for the uncommitted change',
        ).toBe(true);
        expect(settled).toBe(false);

        await holder.query('COMMIT');
        finished = true;

        const saved = await saving;
        expect(saved.plan?.version).toBe(2);
        const row = saved.plan!.goals.find(
          (goal) => goal.goalId === seeded.goalId,
        )!;
        expect(row.plannedAttention).toBe(30);
        expect(FLAG[kind](row as never)).toBe(true);
        expect(
          (await planRowsOf(seeded.workspaceId)).versions.filter(
            (v) => v.week_start === W1,
          ),
        ).toHaveLength(2);
      } finally {
        if (!finished) await holder.query('ROLLBACK');
        holder.release();
      }
    },
    20_000,
  );
});
