import type { TransactionContext } from '../../../common/unit-of-work.js';
import { FakeClock } from '../../../../test/support/fake-clock.js';
import { insertGoal } from '../../../../test/support/goal-fixtures.js';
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
  insertWeek,
  weekRowsOf,
} from '../../../../test/support/week-fixtures.js';
import { planRowsOf } from '../../../../test/support/weekly-plan-fixtures.js';
import { goalRowsOf } from '../../../../test/support/goal-fixtures.js';
import { WeekFinalizedError, WeekLock } from '../../weeks/contracts/index.js';
import { PrismaWeekRepository } from '../../weeks/infrastructure/prisma-week-repository.js';
import { CallerWorkspace } from '../../workspaces/application/caller-workspace.js';
import { PlanGoalsNotEligibleError } from '../domain/errors.js';
import { PrismaWeeklyPlanRepository } from '../infrastructure/prisma-weekly-plan-repository.js';
import { ConfirmFirstPlan } from './confirm-first-plan.js';
import { PlanningRange } from './planning-range.js';
import { WeeklyPlanAssembler } from './weekly-plan-assembler.js';

const NOW = new Date('2026-03-18T12:00:00.123Z');
const W = '2026-03-16';

type Change = 'finalize' | 'archiveProject' | 'archiveGoal' | 'completeGoal';
const CHANGES: Change[] = [
  'finalize',
  'archiveProject',
  'archiveGoal',
  'completeGoal',
];
const REASON = {
  archiveProject: 'project_archived',
  archiveGoal: 'goal_archived',
  completeGoal: 'goal_completed',
} as const;

/** `createFirst` waits for `release` after the plan locks are taken, so the confirm holds them. */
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

  override async createFirst(
    plan: Parameters<PrismaWeeklyPlanRepository['createFirst']>[0],
    tx: TransactionContext,
  ) {
    this.enter();
    await this.released;
    return super.createFirst(plan, tx);
  }
}

describe('ConfirmFirstPlan against a concurrent finalization, Archive Project, Archive Goal and Complete Goal (int, US-06-04-api AC-1, AC-4, AC-5, NFR-003)', () => {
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

  const confirmOf = (plans = new PrismaWeeklyPlanRepository()) =>
    new ConfirmFirstPlan(
      app.unitOfWork,
      new CallerWorkspace(app.workspaces),
      app.goalReferences,
      new WeekLock(new PrismaWeekRepository()),
      plans,
      clock,
      new WeeklyPlanAssembler(app.weekCalendar, app.goalReferences),
      app.weekCalendar,
      new PlanningRange(app.weekCalendar),
    );

  async function seed() {
    const user = await createUserWithWorkspace();
    await insertWeek(user.workspaceId, W);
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
    });
    return { ...user, projectId, goalId };
  }
  type Seeded = Awaited<ReturnType<typeof seed>>;

  const command = (seeded: Seeded) => ({
    userId: seeded.id,
    week: W,
    goals: [{ goalId: seeded.goalId, plannedAttention: 40 }],
  });

  /** The change through its own use case or statement, on its own connection. */
  const change = (kind: Change, seeded: Seeded): Promise<unknown> => {
    if (kind === 'finalize') return finalizeWeek(seeded.workspaceId, W);
    if (kind === 'archiveProject')
      return app.archiveProject.execute({
        userId: seeded.id,
        projectId: seeded.projectId,
      });
    const goal = { userId: seeded.id, goalId: seeded.goalId };
    return kind === 'archiveGoal'
      ? app.archiveGoal.execute(goal)
      : app.completeGoal.execute(goal);
  };

  /** The same change written and left uncommitted on a held connection. */
  const uncommitted = (kind: Change, seeded: Seeded): [string, string[]] =>
    kind === 'finalize'
      ? [
          'UPDATE app.weeks SET finalized_at = now() WHERE workspace_id = $1 AND week_start = $2::date',
          [seeded.workspaceId, W],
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

  it.each(CHANGES)(
    '(a) the confirm first: %s waits for the locks of the confirm, then commits (AC-4, AC-5)',
    async (kind) => {
      const seeded = await seed();
      const plans = new PausedPlans();
      const confirm = confirmOf(plans).execute(command(seeded));
      await plans.entered;

      let settled = false;
      const rival = change(kind, seeded);
      void rival.then(
        () => (settled = true),
        () => (settled = true),
      );
      const waiting = await waitsForLock(0, () => settled);
      expect(settled, 'the change must wait before the confirm commits').toBe(
        false,
      );
      expect(waiting, 'the change must wait for the confirm').toBe(true);

      plans.proceed();

      await expect(confirm).resolves.toMatchObject({
        plan: { version: 1, goals: [{ goalId: seeded.goalId }] },
      });
      await expect(rival).resolves.not.toThrow();
      expect((await planRowsOf(seeded.workspaceId)).positions).toHaveLength(1);
      await expectChanged(kind, seeded);
    },
    20_000,
  );

  it.each(CHANGES)(
    '(b) %s first: the confirm waits for the uncommitted change, then is refused and stores nothing (AC-1, AC-4, AC-5)',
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

        const confirm = confirmOf().execute(command(seeded));
        let settled = false;
        void confirm.then(
          () => (settled = true),
          () => (settled = true),
        );
        expect(
          await waitsForLock(rows[0]!.pid, () => settled),
          'the confirm must wait for the uncommitted change',
        ).toBe(true);
        expect(settled).toBe(false);

        await holder.query('COMMIT');
        finished = true;

        const error = await confirm.then(
          () => 'resolved',
          (reason: unknown) => reason,
        );
        if (kind === 'finalize') {
          expect(error).toBeInstanceOf(WeekFinalizedError);
        } else {
          expect(error).toBeInstanceOf(PlanGoalsNotEligibleError);
          expect((error as PlanGoalsNotEligibleError).goals).toEqual([
            { index: 0, reason: REASON[kind] },
          ]);
        }
        expect(await planRowsOf(seeded.workspaceId)).toEqual({
          plans: [],
          versions: [],
          versionGoals: [],
          positions: [],
        });
        expect(await weekRowsOf(seeded.workspaceId)).toEqual([
          { week_start: W, finalized: kind === 'finalize' },
        ]);
      } finally {
        if (!finished) await holder.query('ROLLBACK');
        holder.release();
      }
    },
    20_000,
  );
});
