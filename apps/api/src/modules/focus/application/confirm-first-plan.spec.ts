import { vi } from 'vitest';
import type { TransactionContext } from '../../../common/unit-of-work.js';
import { FakeClock } from '../../../../test/support/fake-clock.js';
import { PassThroughUnitOfWork } from '../../../../test/support/identity-fakes.js';
import type {
  GoalRefusal,
  GoalReferences,
} from '../../goals/contracts/index.js';
import {
  WeekFinalizedError,
  type WeekCalendar,
  type WeekLock,
} from '../../weeks/contracts/index.js';
import {
  WorkspaceAccessDeniedError,
  WorkspaceResourceNotFoundError,
  type CallerWorkspace,
} from '../../workspaces/contracts/index.js';
import {
  PlanGoalsNotEligibleError,
  PlanLimitsBrokenError,
  StalePlanWriteError,
  WeekBeyondPlanningRangeError,
  WeekInPastError,
} from '../domain/errors.js';
import { ConfirmFirstPlan } from './confirm-first-plan.js';
import type { PlanningRange } from './planning-range.js';
import type {
  WeeklyPlanAssembler,
  WeeklyPlanRead,
} from './weekly-plan-assembler.js';
import {
  WeeklyPlanRepository,
  type PlanGoal,
  type StoredPlan,
} from './weekly-plan-repository.js';

const NOW = new Date('2026-03-18T12:00:00.123Z');
const WEEK = '2026-03-16';
const CURRENT = '2026-03-16';
const LAST_PLANNABLE = '2026-04-13';
const USER = 'user-1';
const WORKSPACE = 'ws-1';
const caller = { userId: USER, workspaceId: WORKSPACE };
const goals: PlanGoal[] = [
  { goalId: 'g-c', plannedAttention: 40 },
  { goalId: 'g-a', plannedAttention: 30 },
  { goalId: 'g-b', plannedAttention: 20 },
];
const projectOf = (goalId: string) => `p-${goalId}`;
const READ: WeeklyPlanRead = {
  weekStart: WEEK,
  timeZone: 'UTC',
  plan: {
    version: 1,
    confirmedAt: NOW,
    goals: [],
    totalPlannedAttention: 90,
    unallocated: 10,
    needsReview: true,
    needsReviewReasons: ['unallocated'],
  },
};

class FakePlans extends WeeklyPlanRepository {
  findCurrentContaining() {
    return Promise.reject(new Error('unused'));
  }

  readonly created: {
    plan: Parameters<WeeklyPlanRepository['createFirst']>[0];
    tx: TransactionContext;
  }[] = [];
  /** `null` = the week already has a plan. */
  exists = false;

  constructor(private readonly log: string[]) {
    super();
  }

  findCurrent(): Promise<StoredPlan | null> {
    return Promise.reject(new Error('unused'));
  }

  lockForSave(): Promise<never> {
    return Promise.reject(new Error('unused'));
  }

  addVersion(): Promise<never> {
    return Promise.reject(new Error('unused'));
  }

  findVersions(): Promise<never> {
    return Promise.reject(new Error('unused'));
  }

  reorder(): Promise<never> {
    return Promise.reject(new Error('unused'));
  }

  createFirst(
    plan: Parameters<WeeklyPlanRepository['createFirst']>[0],
    tx: TransactionContext,
  ): Promise<StoredPlan | null> {
    this.log.push('createFirst');
    this.created.push({ plan, tx });
    if (this.exists) return Promise.resolve(null);
    return Promise.resolve({
      weekStart: plan.weekStart,
      version: 1,
      confirmedAt: plan.confirmedAt,
      goals: plan.goals,
    });
  }
}

function setup(
  options: {
    /** What the fake `refsOf` rejects with: the first unknown or foreign Goal. */
    refsOfFails?: Error;
    assertOpenFails?: unknown;
    week?: string;
    /** What the fake `lockForPlan` answers: Goal ID → refusal. */
    refusals?: [string, GoalRefusal][];
  } = {},
) {
  const log: string[] = [];
  const txs: TransactionContext[] = [];
  const seen = (name: string, tx: TransactionContext) => {
    log.push(name);
    txs.push(tx);
  };
  const callerWorkspace = {
    of: vi.fn((_userId: string, tx: TransactionContext) => {
      seen('workspace', tx);
      return Promise.resolve({ workspaceId: WORKSPACE });
    }),
  };
  const goalReferences = {
    refsOf: vi.fn(
      (ref: { goalIds: string[]; caller: unknown }, tx: TransactionContext) => {
        seen('refsOf', tx);
        if (options.refsOfFails) return Promise.reject(options.refsOfFails);
        return Promise.resolve(
          ref.goalIds.map((goalId) => ({
            goalId,
            projectId: projectOf(goalId),
          })),
        );
      },
    ),
    lockForPlan: vi.fn((_ref: unknown, tx: TransactionContext) => {
      seen('lockForPlan', tx);
      return Promise.resolve(new Map(options.refusals ?? []));
    }),
  };
  const weekLock = {
    assertOpen: vi.fn(
      (_workspaceId: string, _weeks: string[], tx: TransactionContext) => {
        seen('assertOpen', tx);
        return options.assertOpenFails
          ? Promise.reject(options.assertOpenFails)
          : Promise.resolve();
      },
    ),
  };
  const weekCalendar = {
    positionOf: vi.fn(
      (workspaceId: string, weekStart: string, tx: TransactionContext) => {
        seen('positionOf', tx);
        return Promise.resolve({
          weekStart,
          workspaceId,
          currentWeekStart: CURRENT,
        });
      },
    ),
  };
  const planningRange = {
    from: vi.fn((currentWeekStart: string) => ({
      currentWeekStart,
      lastPlannableWeekStart: LAST_PLANNABLE,
    })),
  };
  const week = options.week ?? WEEK;
  const assembler = {
    assemble: vi.fn((_input: unknown, tx: TransactionContext) => {
      seen('assemble', tx);
      return Promise.resolve(READ);
    }),
  };
  const plans = new FakePlans(log);
  const clock = new FakeClock(NOW);
  const useCase = new ConfirmFirstPlan(
    new PassThroughUnitOfWork(log),
    callerWorkspace as unknown as CallerWorkspace,
    goalReferences as unknown as GoalReferences,
    weekLock as unknown as WeekLock,
    plans,
    clock,
    assembler as unknown as WeeklyPlanAssembler,
    weekCalendar as unknown as WeekCalendar,
    planningRange as unknown as PlanningRange,
  );
  return {
    useCase,
    log,
    txs,
    callerWorkspace,
    goalReferences,
    weekLock,
    weekCalendar,
    planningRange,
    plans,
    clock,
    assembler,
    run: () => useCase.execute({ userId: USER, week, goals }),
  };
}

describe('ConfirmFirstPlan (US-06-02-api AC-1, AC-3, AC-4, AC-5; US-06-04-api AC-1..AC-3, AC-6)', () => {
  it('runs the steps in lock order inside one transaction (AC-1, C3, ADR-014; US-06-04-api AC-6)', async () => {
    const { run, log } = setup();

    await run();

    expect(log).toEqual([
      'uow.begin',
      'workspace',
      'refsOf',
      'positionOf',
      'assertOpen',
      'lockForPlan',
      'createFirst',
      'assemble',
      'uow.commit',
    ]);
  });

  it('passes the one transaction to every call (AC-1)', async () => {
    const { run, txs, plans } = setup();

    await run();

    expect(new Set(txs).size).toBe(1);
    expect(plans.created).toHaveLength(1);
    expect(plans.created[0]!.tx).toBe(txs[0]);
  });

  it('resolves each Goal in request order for the caller Workspace (AC-1, AC-5)', async () => {
    const { run, goalReferences } = setup();

    await run();

    expect(goalReferences.refsOf).toHaveBeenCalledTimes(1);
    expect(goalReferences.refsOf.mock.calls[0]![0]).toEqual({
      goalIds: goals.map((goal) => goal.goalId),
      caller,
    });
  });

  it('opens the week for the caller Workspace before any lock of its own (AC-1, BR-029)', async () => {
    const { run, weekLock } = setup();

    await run();

    expect(weekLock.assertOpen).toHaveBeenCalledTimes(1);
    expect(weekLock.assertOpen.mock.calls[0]!.slice(0, 2)).toEqual([
      WORKSPACE,
      [WEEK],
    ]);
  });

  it('locks the references `refsOf` answered, in request order, for the caller (AC-1, C3)', async () => {
    const { run, goalReferences } = setup();

    await run();

    expect(goalReferences.lockForPlan).toHaveBeenCalledTimes(1);
    expect(goalReferences.lockForPlan.mock.calls[0]![0]).toEqual({
      goals: goals.map((goal) => ({
        goalId: goal.goalId,
        projectId: projectOf(goal.goalId),
      })),
      caller,
    });
  });

  it('stores the plan of the caller Workspace at the Clock time with the Goals in request order (AC-1)', async () => {
    const { run, plans } = setup();

    await run();

    expect(plans.created[0]!.plan).toEqual({
      workspaceId: WORKSPACE,
      weekStart: WEEK,
      confirmedAt: NOW,
      goals,
    });
  });

  it('takes confirmedAt from the Clock, not from the system time (AC-1, ADR-006)', async () => {
    const { run, plans, clock } = setup();
    clock.set(new Date('2030-01-02T03:04:05.678Z'));

    await run();

    expect(plans.created[0]!.plan.confirmedAt).toEqual(
      new Date('2030-01-02T03:04:05.678Z'),
    );
  });

  it('answers what the assembler read for the stored plan of the week (AC-2, D-06-13)', async () => {
    const { run, assembler, plans, txs } = setup();

    await expect(run()).resolves.toBe(READ);

    expect(assembler.assemble).toHaveBeenCalledTimes(1);
    expect(assembler.assemble.mock.calls[0]![0]).toEqual({
      caller,
      weekStart: WEEK,
      stored: {
        weekStart: WEEK,
        version: 1,
        confirmedAt: NOW,
        goals: plans.created[0]!.plan.goals,
      },
    });
    expect(new Set(txs).size).toBe(1);
  });

  it('assembles in the same transaction after createFirst, so the answer is the stored plan (AC-2)', async () => {
    const { run, log } = setup();

    await run();

    expect(log.indexOf('assemble')).toBe(log.indexOf('createFirst') + 1);
    expect(log.at(-1)).toBe('uow.commit');
  });

  it('throws StalePlanWriteError when the week already has a plan (AC-4)', async () => {
    const { run, plans, log, assembler } = setup();
    plans.exists = true;

    await expect(run()).rejects.toBeInstanceOf(StalePlanWriteError);

    expect(log).not.toContain('uow.commit');
    expect(assembler.assemble).not.toHaveBeenCalled();
  });

  it.each([
    ['an unknown Goal', new WorkspaceResourceNotFoundError('goal')],
    ['a foreign Goal', new WorkspaceAccessDeniedError()],
  ])(
    'stops at the first failing refsOf for %s: nothing is locked or written (AC-5)',
    async (_name, error) => {
      const { run, log, goalReferences, plans } = setup({
        refsOfFails: error,
      });

      await expect(run()).rejects.toBe(error);

      expect(goalReferences.refsOf).toHaveBeenCalledTimes(1);
      expect(log).not.toContain('positionOf');
      expect(log).not.toContain('assertOpen');
      expect(log).not.toContain('lockForPlan');
      expect(plans.created).toEqual([]);
    },
  );

  it('rethrows WeekFinalizedError unchanged before locking Goals or writing (BR-029)', async () => {
    const error = new WeekFinalizedError(WEEK);
    const { run, log, plans } = setup({ assertOpenFails: error });

    await expect(run()).rejects.toBe(error);

    expect(log).not.toContain('lockForPlan');
    expect(plans.created).toEqual([]);
  });

  it('reads the position of the week for the caller Workspace in the one transaction (AC-2, AC-3, ADR-006)', async () => {
    const { run, weekCalendar, planningRange, txs } = setup();

    await run();

    expect(weekCalendar.positionOf).toHaveBeenCalledTimes(1);
    expect(weekCalendar.positionOf.mock.calls[0]![0]).toBe(WORKSPACE);
    expect(weekCalendar.positionOf.mock.calls[0]![1]).toBe(WEEK);
    expect(weekCalendar.positionOf.mock.calls[0]![2]).toBe(txs[0]);
    expect(planningRange.from).toHaveBeenCalledWith(CURRENT);
  });

  it.each([
    ['2026-03-09', WeekInPastError],
    ['2026-04-20', WeekBeyondPlanningRangeError],
  ])(
    'refuses the week %s before any lock or write, with no week row (AC-2, AC-3, AC-6)',
    async (week, error) => {
      const { run, log, weekLock, goalReferences, plans } = setup({ week });

      await expect(run()).rejects.toBeInstanceOf(error);

      expect(weekLock.assertOpen).not.toHaveBeenCalled();
      expect(goalReferences.lockForPlan).not.toHaveBeenCalled();
      expect(plans.created).toEqual([]);
      expect(log).not.toContain('uow.commit');
    },
  );

  it.each([
    ['the current Monday', CURRENT],
    ['the last plannable Monday', LAST_PLANNABLE],
  ])('accepts %s (AC-3)', async (_name, week) => {
    const { run, plans } = setup({ week });

    await run();

    expect(plans.created).toHaveLength(1);
  });

  it('lets a range refusal win over a finalized week and an ineligible Goal (AC-6)', async () => {
    const { run, weekLock } = setup({
      week: '2026-03-09',
      assertOpenFails: new WeekFinalizedError('2026-03-09'),
      refusals: [['g-a', 'goal_archived']],
    });

    await expect(run()).rejects.toBeInstanceOf(WeekInPastError);

    expect(weekLock.assertOpen).not.toHaveBeenCalled();
  });

  it('refuses ineligible Goals with every request index, ascending, and writes nothing (AC-1)', async () => {
    const { run, plans, assembler, log } = setup({
      // The map is not in request order: g-b (2) is listed before g-c (0).
      refusals: [
        ['g-b', 'goal_completed'],
        ['g-c', 'project_archived'],
      ],
    });

    const caught = await run().then(
      () => null,
      (reason: unknown) => reason,
    );

    expect(caught).toBeInstanceOf(PlanGoalsNotEligibleError);
    expect((caught as PlanGoalsNotEligibleError).goals).toEqual([
      { index: 0, reason: 'project_archived' },
      { index: 2, reason: 'goal_completed' },
    ]);
    expect(plans.created).toEqual([]);
    expect(assembler.assemble).not.toHaveBeenCalled();
    expect(log).not.toContain('uow.commit');
  });

  it('answers the Goal refusal, not StalePlanWriteError, when the week already has a plan (AC-6)', async () => {
    const { run, plans } = setup({ refusals: [['g-a', 'goal_archived']] });
    plans.exists = true;

    await expect(run()).rejects.toBeInstanceOf(PlanGoalsNotEligibleError);

    expect(plans.created).toEqual([]);
  });

  it('rethrows WeekFinalizedError before the Goals are locked, whatever their state (AC-4, AC-6)', async () => {
    const error = new WeekFinalizedError(WEEK);
    const { run, goalReferences } = setup({
      assertOpenFails: error,
      refusals: [['g-a', 'goal_archived']],
    });

    await expect(run()).rejects.toBe(error);

    expect(goalReferences.lockForPlan).not.toHaveBeenCalled();
  });

  it('stores the plan when the answer of lockForPlan is empty (AC-1)', async () => {
    const { run, plans } = setup({ refusals: [] });

    await run();

    expect(plans.created).toHaveLength(1);
  });
});

describe('ConfirmFirstPlan without the request DTO (US-06-25-api AC-2)', () => {
  it.each<[string, PlanGoal[], 'goal_count' | 'total_above_max']>([
    ['no Goal', [], 'goal_count'],
    [
      '101 Goals',
      Array.from({ length: 101 }, (_, i) => ({
        goalId: `g-${i}`,
        plannedAttention: 1,
      })),
      'goal_count',
    ],
    [
      'a total of 101',
      [
        { goalId: 'g-a', plannedAttention: 51 },
        { goalId: 'g-b', plannedAttention: 50 },
      ],
      'total_above_max',
    ],
  ])(
    'rejects %s before any port is called (AC-2, BR-019, D-06-34)',
    async (_name, broken, reason) => {
      const { useCase, log } = setup();

      const error = await useCase
        .execute({ userId: USER, week: WEEK, goals: broken })
        .then(
          () => 'resolved',
          (caught: unknown) => caught,
        );

      expect(error).toBeInstanceOf(PlanLimitsBrokenError);
      expect((error as PlanLimitsBrokenError).reason).toBe(reason);
      expect(log).toEqual([]);
    },
  );
});
