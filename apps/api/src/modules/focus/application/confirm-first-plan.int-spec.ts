import { FakeClock } from '../../../../test/support/fake-clock.js';
import {
  cleanIdentity,
  closeIdentityDb,
} from '../../../../test/support/identity-fixtures.js';
import {
  compileGoalsTestModule,
  type GoalsTestApp,
} from '../../../../test/support/goals-test-module.js';
import { createUserWithWorkspace } from '../../../../test/support/project-fixtures.js';
import {
  insertWeek,
  weekRowsOf,
} from '../../../../test/support/week-fixtures.js';
import {
  planRowsOf,
  seedGoals,
} from '../../../../test/support/weekly-plan-fixtures.js';
import { WeekFinalizedError, WeekLock } from '../../weeks/contracts/index.js';
import { PrismaWeekRepository } from '../../weeks/infrastructure/prisma-week-repository.js';
import { CallerWorkspace } from '../../workspaces/application/caller-workspace.js';
import {
  WorkspaceAccessDeniedError,
  WorkspaceResourceNotFoundError,
} from '../../workspaces/contracts/index.js';
import {
  PlanGoalsNotEligibleError,
  StalePlanWriteError,
  WeekBeyondPlanningRangeError,
  WeekInPastError,
} from '../domain/errors.js';
import { PrismaWeeklyPlanRepository } from '../infrastructure/prisma-weekly-plan-repository.js';
import { ConfirmFirstPlan } from './confirm-first-plan.js';
import { PlanningRange } from './planning-range.js';
import { WeeklyPlanAssembler } from './weekly-plan-assembler.js';

const NOW = new Date('2026-03-18T12:00:00.123Z');
const WEEK = '2026-03-16';
const UNKNOWN_GOAL = '99999999-8a6f-4c52-9b1a-2f7f2d0a1c99';

describe('ConfirmFirstPlan (int, US-06-02-api AC-1, AC-4, AC-5; US-06-04-api AC-1..AC-4, AC-6)', () => {
  let app: GoalsTestApp;
  let useCase: ConfirmFirstPlan;

  beforeEach(async () => {
    const clock = new FakeClock(NOW);
    app = await compileGoalsTestModule({ clock });
    useCase = new ConfirmFirstPlan(
      app.unitOfWork,
      new CallerWorkspace(app.workspaces),
      app.goalReferences,
      new WeekLock(new PrismaWeekRepository()),
      new PrismaWeeklyPlanRepository(),
      clock,
      new WeeklyPlanAssembler(app.weekCalendar, app.goalReferences),
      app.weekCalendar,
      new PlanningRange(app.weekCalendar),
    );
  });

  afterEach(async () => {
    await cleanIdentity();
    await app?.moduleRef.close();
  });

  afterAll(closeIdentityDb);

  async function seed(count = 3) {
    const user = await createUserWithWorkspace();
    const { goalIds, projectId } = await seedGoals(user.workspaceId, count);
    return { ...user, goalIds, projectId };
  }

  const NOTHING = { plans: [], versions: [], versionGoals: [], positions: [] };

  it('stores the plan, takes the week lock and answers the assembled read (AC-1, AC-2, AC-3)', async () => {
    const { id, workspaceId, goalIds, projectId } = await seed();
    const [a, b, c] = goalIds as [string, string, string];
    const goals = [
      { goalId: c, plannedAttention: 40 },
      { goalId: a, plannedAttention: 30 },
      { goalId: b, plannedAttention: 20 },
    ];

    const confirmed = await useCase.execute({ userId: id, week: WEEK, goals });

    const row = (goalId: string, plannedAttention: number) => ({
      goalId,
      plannedAttention,
      name: expect.stringMatching(/^Goal \d$/) as unknown,
      completed: false,
      archived: false,
      project: { id: projectId, name: 'Health', archived: false },
      causesNeedsReview: false,
    });
    expect(confirmed).toEqual({
      weekStart: WEEK,
      timeZone: 'UTC',
      plan: {
        version: 1,
        confirmedAt: NOW,
        goals: [row(c, 40), row(a, 30), row(b, 20)],
        totalPlannedAttention: 90,
        unallocated: 10,
        needsReview: true,
        needsReviewReasons: ['unallocated'],
      },
    });
    expect(
      (await planRowsOf(workspaceId)).positions.map((p) => p.goal_id),
    ).toEqual([c, a, b]);
    expect(await weekRowsOf(workspaceId)).toEqual([
      { week_start: WEEK, finalized: false },
    ]);
  });

  it('refuses a finalized week with WeekFinalizedError and stores nothing (BR-029, ADR-014)', async () => {
    const { id, workspaceId, goalIds } = await seed();
    await insertWeek(workspaceId, WEEK, true);

    await expect(
      useCase.execute({
        userId: id,
        week: WEEK,
        goals: [{ goalId: goalIds[0]!, plannedAttention: 50 }],
      }),
    ).rejects.toBeInstanceOf(WeekFinalizedError);

    expect(await planRowsOf(workspaceId)).toEqual(NOTHING);
  });

  /** The error of a refused confirm, or the failure of the test when it resolved. */
  async function refusal(
    userId: string,
    week: string,
    goalIds: string[],
  ): Promise<unknown> {
    return useCase
      .execute({
        userId,
        week,
        goals: goalIds.map((goalId) => ({ goalId, plannedAttention: 20 })),
      })
      .then(
        () => 'resolved',
        (reason: unknown) => reason,
      );
  }

  it.each([
    ['an archived Goal', { goalArchived: true }, 'goal_archived'],
    [
      'a Completed Goal',
      { goalStatus: 'completed' as const },
      'goal_completed',
    ],
    [
      'a Goal of an archived Project',
      { projectArchived: true },
      'project_archived',
    ],
    [
      'a Goal that is archived and Completed',
      { goalArchived: true, goalStatus: 'completed' as const },
      'goal_archived',
    ],
    [
      'an archived Goal of an archived Project',
      { goalArchived: true, projectArchived: true },
      'project_archived',
    ],
  ])(
    'refuses %s with its reason, storing no plan and no week row (AC-1, D-06-14)',
    async (_name, options, reason) => {
      const user = await createUserWithWorkspace();
      const { goalIds } = await seedGoals(user.workspaceId, 1, options);

      const error = await refusal(user.id, WEEK, goalIds);

      expect(error).toBeInstanceOf(PlanGoalsNotEligibleError);
      expect((error as PlanGoalsNotEligibleError).goals).toEqual([
        { index: 0, reason },
      ]);
      expect(await planRowsOf(user.workspaceId)).toEqual(NOTHING);
      expect(await weekRowsOf(user.workspaceId)).toEqual([]);
    },
  );

  it('names every ineligible Goal by request index and leaves the Active one out (AC-1)', async () => {
    const user = await createUserWithWorkspace();
    const active = await seedGoals(user.workspaceId, 1);
    const archived = await seedGoals(user.workspaceId, 1, {
      goalArchived: true,
    });
    const completed = await seedGoals(user.workspaceId, 1, {
      goalStatus: 'completed',
    });

    const error = await refusal(user.id, WEEK, [
      completed.goalIds[0]!,
      active.goalIds[0]!,
      archived.goalIds[0]!,
    ]);

    expect(error).toBeInstanceOf(PlanGoalsNotEligibleError);
    expect((error as PlanGoalsNotEligibleError).goals).toEqual([
      { index: 0, reason: 'goal_completed' },
      { index: 2, reason: 'goal_archived' },
    ]);
    expect(await planRowsOf(user.workspaceId)).toEqual(NOTHING);
    expect(await weekRowsOf(user.workspaceId)).toEqual([]);
  });

  it.each([
    ['a Monday before the current one', '2026-03-09', WeekInPastError],
    [
      'the Monday 5 weeks after the current one',
      '2026-04-20',
      WeekBeyondPlanningRangeError,
    ],
  ])(
    'refuses %s with the range error, storing no plan and no week row (AC-2, AC-3, ADR-006)',
    async (_name, week, errorClass) => {
      const { id, workspaceId, goalIds } = await seed(1);

      const error = await refusal(id, week, goalIds);

      expect(error).toBeInstanceOf(errorClass);
      expect(await planRowsOf(workspaceId)).toEqual(NOTHING);
      expect(await weekRowsOf(workspaceId)).toEqual([]);
    },
  );

  it('accepts the Monday 4 weeks after the current one (AC-3)', async () => {
    const { id, workspaceId, goalIds } = await seed(1);

    expect(await refusal(id, '2026-04-13', goalIds)).toBe('resolved');

    expect((await planRowsOf(workspaceId)).plans).toEqual([
      { week_start: '2026-04-13', version: 1 },
    ]);
  });

  it('lets the range win over a finalized past week (AC-2, AC-6)', async () => {
    const { id, workspaceId, goalIds } = await seed(1);
    await insertWeek(workspaceId, '2026-03-09', true);

    expect(await refusal(id, '2026-03-09', goalIds)).toBeInstanceOf(
      WeekInPastError,
    );

    expect(await planRowsOf(workspaceId)).toEqual(NOTHING);
  });

  it('lets a finalized week win over an ineligible Goal (AC-4, AC-6)', async () => {
    const user = await createUserWithWorkspace();
    const { goalIds } = await seedGoals(user.workspaceId, 1, {
      goalArchived: true,
    });
    await insertWeek(user.workspaceId, WEEK, true);

    expect(await refusal(user.id, WEEK, goalIds)).toBeInstanceOf(
      WeekFinalizedError,
    );
  });

  it('lets a foreign Goal on a past week answer WorkspaceAccessDeniedError (AC-6)', async () => {
    const caller = await seed(1);
    const stranger = await seed(1);

    expect(
      await refusal(caller.id, '2026-03-09', [stranger.goalIds[0]!]),
    ).toBeInstanceOf(WorkspaceAccessDeniedError);
  });

  it('answers the Goal refusal, not StalePlanWriteError, when the week already has a plan (AC-6)', async () => {
    const { id, workspaceId, goalIds } = await seed(2);
    expect(await refusal(id, WEEK, [goalIds[0]!])).toBe('resolved');
    await app.archiveGoal.execute({ userId: id, goalId: goalIds[1]! });
    const before = await planRowsOf(workspaceId);

    const error = await refusal(id, WEEK, [goalIds[1]!]);

    expect(error).toBeInstanceOf(PlanGoalsNotEligibleError);
    expect(await planRowsOf(workspaceId)).toEqual(before);
  });

  it('lets exactly one of two concurrent first confirms win; the other gets StalePlanWriteError (AC-4, NFR-003)', async () => {
    const { id, workspaceId, goalIds } = await seed();
    const confirm = (goalId: string) =>
      useCase.execute({
        userId: id,
        week: WEEK,
        goals: [{ goalId, plannedAttention: 50 }],
      });

    const results = await Promise.allSettled([
      confirm(goalIds[0]!),
      confirm(goalIds[1]!),
    ]);

    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
    const rejected = results.filter((r) => r.status === 'rejected');
    expect(rejected).toHaveLength(1);
    expect(rejected[0]!.reason).toBeInstanceOf(StalePlanWriteError);
    const rows = await planRowsOf(workspaceId);
    expect(rows.plans).toEqual([{ week_start: WEEK, version: 1 }]);
    expect(rows.versions).toHaveLength(1);
    expect(rows.versionGoals).toHaveLength(1);
    expect(rows.positions).toHaveLength(1);
  });

  it('answers StalePlanWriteError to a repeat of a confirm that succeeded (AC-4, ADR-016 §1)', async () => {
    const { id, workspaceId, goalIds } = await seed();
    const command = {
      userId: id,
      week: WEEK,
      goals: [{ goalId: goalIds[0]!, plannedAttention: 50 }],
    };
    await useCase.execute(command);
    const before = await planRowsOf(workspaceId);

    await expect(useCase.execute(command)).rejects.toBeInstanceOf(
      StalePlanWriteError,
    );

    expect(before.plans).toHaveLength(1);
    expect(await planRowsOf(workspaceId)).toEqual(before);
  });

  it('refuses a Goal of another Workspace with WorkspaceAccessDeniedError, locking and storing nothing (AC-5, ADR-011)', async () => {
    const caller = await seed();
    const stranger = await seed(1);

    await expect(
      useCase.execute({
        userId: caller.id,
        week: WEEK,
        goals: [
          { goalId: caller.goalIds[0]!, plannedAttention: 30 },
          { goalId: stranger.goalIds[0]!, plannedAttention: 30 },
        ],
      }),
    ).rejects.toBeInstanceOf(WorkspaceAccessDeniedError);

    expect(await planRowsOf(caller.workspaceId)).toEqual(NOTHING);
    expect(await weekRowsOf(caller.workspaceId)).toEqual([]);
    expect(await planRowsOf(stranger.workspaceId)).toEqual(NOTHING);
  });

  it('refuses an unknown Goal with WorkspaceResourceNotFoundError, locking and storing nothing (AC-5)', async () => {
    const { id, workspaceId, goalIds } = await seed();

    await expect(
      useCase.execute({
        userId: id,
        week: WEEK,
        goals: [
          { goalId: goalIds[0]!, plannedAttention: 30 },
          { goalId: UNKNOWN_GOAL, plannedAttention: 30 },
        ],
      }),
    ).rejects.toBeInstanceOf(WorkspaceResourceNotFoundError);

    expect(await planRowsOf(workspaceId)).toEqual(NOTHING);
    expect(await weekRowsOf(workspaceId)).toEqual([]);
  });

  it.each([
    ['a foreign Goal before an unknown one', true, WorkspaceAccessDeniedError],
    [
      'an unknown Goal before a foreign one',
      false,
      WorkspaceResourceNotFoundError,
    ],
  ])(
    'lets the first of several refused Goals decide: %s (AC-5, C2)',
    async (_name, foreignFirst, error) => {
      const caller = await seed(1);
      const stranger = await seed(1);
      const foreign = { goalId: stranger.goalIds[0]!, plannedAttention: 30 };
      const unknown = { goalId: UNKNOWN_GOAL, plannedAttention: 30 };

      await expect(
        useCase.execute({
          userId: caller.id,
          week: WEEK,
          goals: foreignFirst ? [foreign, unknown] : [unknown, foreign],
        }),
      ).rejects.toBeInstanceOf(error);

      expect(await planRowsOf(caller.workspaceId)).toEqual(NOTHING);
    },
  );
});
