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
  type CallerWorkspace,
} from '../../workspaces/contracts/index.js';
import {
  PlanGoalsNotEligibleError,
  PlanLimitsBrokenError,
  StalePlanWriteError,
  WeekBeyondPlanningRangeError,
  WeekInPastError,
} from '../domain/errors.js';
import type { PlanningRange } from './planning-range.js';
import { SavePlanChanges } from './save-plan-changes.js';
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
const CONFIRMED = new Date('2026-03-17T08:00:00.000Z');
const WEEK = '2026-03-16';
const CURRENT = '2026-03-16';
const LAST_PLANNABLE = '2026-04-13';
const USER = 'user-1';
const WORKSPACE = 'ws-1';
const PLAN = 'plan-1';
const caller = { userId: USER, workspaceId: WORKSPACE };

/** Version 1 of the plan: Goals in plan order; `g-d` was dropped earlier but keeps its position. */
const CURRENT_GOALS: PlanGoal[] = [
  { goalId: 'g-c', plannedAttention: 40 },
  { goalId: 'g-a', plannedAttention: 30 },
  { goalId: 'g-b', plannedAttention: 20 },
];
const PLAN_ORDER = ['g-c', 'g-a', 'g-b', 'g-d'];
const STORED: StoredPlan = {
  weekStart: WEEK,
  version: 1,
  confirmedAt: CONFIRMED,
  goals: CURRENT_GOALS,
};
const READ: WeeklyPlanRead = {
  weekStart: WEEK,
  timeZone: 'UTC',
  plan: {
    version: 2,
    confirmedAt: NOW,
    goals: [],
    totalPlannedAttention: 90,
    unallocated: 10,
    needsReview: true,
    needsReviewReasons: ['unallocated'],
  },
};

const SUBSTANTIVE: PlanGoal[] = [
  { goalId: 'g-a', plannedAttention: 35 },
  { goalId: 'g-c', plannedAttention: 40 },
  { goalId: 'g-b', plannedAttention: 20 },
];
const ORDER_ONLY: PlanGoal[] = [
  { goalId: 'g-b', plannedAttention: 20 },
  { goalId: 'g-c', plannedAttention: 40 },
  { goalId: 'g-a', plannedAttention: 30 },
];
const UNCHANGED: PlanGoal[] = CURRENT_GOALS;

class FakePlans extends WeeklyPlanRepository {
  findCurrentContaining() {
    return Promise.reject(new Error('unused'));
  }

  /** `null` = the week has no plan. */
  locked: { planId: string; version: number } | null = {
    planId: PLAN,
    version: 1,
  };
  /** What `addVersion` answers; `false` = the plan moved on. */
  versionStored = true;
  readonly versions: {
    input: Parameters<WeeklyPlanRepository['addVersion']>[0];
    tx: TransactionContext;
  }[] = [];
  readonly reorders: {
    input: Parameters<WeeklyPlanRepository['reorder']>[0];
    tx: TransactionContext;
  }[] = [];
  readonly locks: {
    query: Parameters<WeeklyPlanRepository['lockForSave']>[0];
    tx: TransactionContext;
  }[] = [];

  constructor(private readonly log: string[]) {
    super();
  }

  findVersions(): Promise<never> {
    return Promise.reject(new Error('unused'));
  }

  findCurrent(): Promise<StoredPlan | null> {
    this.log.push('findCurrent');
    return Promise.resolve(STORED);
  }

  createFirst(): Promise<StoredPlan | null> {
    return Promise.reject(new Error('a save must not create a first plan'));
  }

  lockForSave(
    query: Parameters<WeeklyPlanRepository['lockForSave']>[0],
    tx: TransactionContext,
  ) {
    this.log.push('lockForSave');
    this.locks.push({ query, tx });
    return Promise.resolve(
      this.locked
        ? { ...this.locked, current: STORED, order: PLAN_ORDER }
        : null,
    );
  }

  addVersion(
    input: Parameters<WeeklyPlanRepository['addVersion']>[0],
    tx: TransactionContext,
  ) {
    this.log.push('addVersion');
    this.versions.push({ input, tx });
    return Promise.resolve(this.versionStored);
  }

  reorder(
    input: Parameters<WeeklyPlanRepository['reorder']>[0],
    tx: TransactionContext,
  ) {
    this.log.push('reorder');
    this.reorders.push({ input, tx });
    return Promise.resolve();
  }
}

function setup(
  options: {
    goals?: PlanGoal[];
    version?: number;
    week?: string;
    refOfFails?: { goalId: string; error: Error };
    assertOpenFails?: unknown;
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
    refOf: vi.fn(
      (ref: { goalId: string; caller: unknown }, tx: TransactionContext) => {
        seen('refOf', tx);
        if (options.refOfFails?.goalId === ref.goalId) {
          return Promise.reject(options.refOfFails.error);
        }
        return Promise.resolve({
          goalId: ref.goalId,
          projectId: `p-${ref.goalId}`,
        });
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
  const assembler = {
    assemble: vi.fn((_input: unknown, tx: TransactionContext) => {
      seen('assemble', tx);
      return Promise.resolve(READ);
    }),
  };
  const plans = new FakePlans(log);
  const clock = new FakeClock(NOW);
  const goals = options.goals ?? SUBSTANTIVE;
  const week = options.week ?? WEEK;
  const version = options.version ?? 1;
  const useCase = new SavePlanChanges(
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
    run: () => useCase.execute({ userId: USER, week, version, goals }),
  };
}

const caught = (run: () => Promise<unknown>): Promise<unknown> =>
  run().then(
    () => 'resolved',
    (reason: unknown) => reason,
  );

describe('SavePlanChanges (US-06-07-api AC-1..AC-5, AC-7)', () => {
  it('runs a substantive save in lock order in one transaction (AC-1, ADR-014)', async () => {
    const { run, log } = setup();

    await run();

    expect(log).toEqual([
      'uow.begin',
      'workspace',
      'refOf',
      'refOf',
      'refOf',
      'positionOf',
      'assertOpen',
      'lockForSave',
      'lockForPlan',
      'addVersion',
      'reorder',
      'findCurrent',
      'assemble',
      'uow.commit',
    ]);
  });

  it('passes the one transaction to every call (AC-1)', async () => {
    const { run, txs, plans } = setup();

    await run();

    expect(new Set(txs).size).toBe(1);
    expect(plans.locks[0]!.tx).toBe(txs[0]);
    expect(plans.versions[0]!.tx).toBe(txs[0]);
    expect(plans.reorders[0]!.tx).toBe(txs[0]);
  });

  it('resolves each Goal in request order for the caller Workspace, then locks the plan of that week (AC-1, ADR-011)', async () => {
    const { run, goalReferences, plans, weekLock } = setup();

    await run();

    expect(goalReferences.refOf.mock.calls.map((call) => call[0])).toEqual(
      SUBSTANTIVE.map((goal) => ({ goalId: goal.goalId, caller })),
    );
    expect(weekLock.assertOpen.mock.calls[0]!.slice(0, 2)).toEqual([
      WORKSPACE,
      [WEEK],
    ]);
    expect(plans.locks[0]!.query).toEqual({
      workspaceId: WORKSPACE,
      weekStart: WEEK,
    });
  });

  it('locks the references `refOf` answered, in request order, for the caller (AC-1, AC-5)', async () => {
    const { run, goalReferences } = setup();

    await run();

    expect(goalReferences.lockForPlan.mock.calls[0]![0]).toEqual({
      goals: SUBSTANTIVE.map((goal) => ({
        goalId: goal.goalId,
        projectId: `p-${goal.goalId}`,
      })),
      caller,
    });
  });

  it('stores version 2 from the Clock with the request Goals, then moves the order (AC-1, ADR-006)', async () => {
    const { run, plans } = setup();

    await run();

    expect(plans.versions).toHaveLength(1);
    expect(plans.versions[0]!.input).toEqual({
      workspaceId: WORKSPACE,
      planId: PLAN,
      expectedVersion: 1,
      confirmedAt: NOW,
      goals: SUBSTANTIVE,
    });
    expect(plans.reorders).toHaveLength(1);
    expect(plans.reorders[0]!.input).toEqual({
      workspaceId: WORKSPACE,
      planId: PLAN,
      order: ['g-a', 'g-c', 'g-b', 'g-d'],
    });
  });

  it('takes confirmedAt from the Clock, not from the system time (AC-1)', async () => {
    const { run, plans, clock } = setup();
    clock.set(new Date('2030-01-02T03:04:05.678Z'));

    await run();

    expect(plans.versions[0]!.input.confirmedAt).toEqual(
      new Date('2030-01-02T03:04:05.678Z'),
    );
  });

  it('answers what the assembler read for the Current plan after the write (AC-1)', async () => {
    const { run, assembler, log, txs } = setup();

    await expect(run()).resolves.toBe(READ);

    expect(assembler.assemble.mock.calls[0]![0]).toEqual({
      caller,
      weekStart: WEEK,
      stored: STORED,
    });
    expect(log.indexOf('findCurrent')).toBeGreaterThan(log.indexOf('reorder'));
    expect(log.indexOf('assemble')).toBe(log.indexOf('findCurrent') + 1);
    expect(new Set(txs).size).toBe(1);
  });

  it('moves only the order for a new order of the same Goals: no version is stored (AC-2)', async () => {
    const { run, plans, log } = setup({ goals: ORDER_ONLY });

    await expect(run()).resolves.toBe(READ);

    expect(plans.versions).toEqual([]);
    expect(plans.reorders).toHaveLength(1);
    expect(plans.reorders[0]!.input).toEqual({
      workspaceId: WORKSPACE,
      planId: PLAN,
      order: ['g-b', 'g-c', 'g-a', 'g-d'],
    });
    expect(log).toEqual([
      'uow.begin',
      'workspace',
      'refOf',
      'refOf',
      'refOf',
      'positionOf',
      'assertOpen',
      'lockForSave',
      'lockForPlan',
      'reorder',
      'findCurrent',
      'assemble',
      'uow.commit',
    ]);
  });

  it('writes nothing for a request equal to the Current version, and still answers the plan (AC-3)', async () => {
    const { run, plans, log } = setup({ goals: UNCHANGED });

    await expect(run()).resolves.toBe(READ);

    expect(plans.versions).toEqual([]);
    expect(plans.reorders).toEqual([]);
    expect(
      log.filter((name) => name === 'addVersion' || name === 'reorder'),
    ).toEqual([]);
    expect(log.at(-2)).toBe('assemble');
  });

  it('refuses a plan row that is not there with StalePlanWriteError, locking and writing nothing (AC-4)', async () => {
    const { run, plans, goalReferences, assembler } = setup();
    plans.locked = null;

    expect(await caught(run)).toBeInstanceOf(StalePlanWriteError);

    expect(goalReferences.lockForPlan).not.toHaveBeenCalled();
    expect(plans.versions).toEqual([]);
    expect(plans.reorders).toEqual([]);
    expect(assembler.assemble).not.toHaveBeenCalled();
  });

  it.each([
    ['below the Current one', 1, 2],
    ['above the Current one', 3, 2],
    ['0 on a stored plan', 0, 1],
  ])(
    'refuses a version %s with StalePlanWriteError before any Goal is checked (AC-4, D-06-17)',
    async (_name, version, currentVersion) => {
      const { run, plans, goalReferences, log } = setup({
        version,
        // Whatever the Goals are: a refusal would be ignored if the version were checked later.
        refusals: [['g-a', 'goal_archived']],
      });
      plans.locked = { planId: PLAN, version: currentVersion };

      expect(await caught(run)).toBeInstanceOf(StalePlanWriteError);

      expect(goalReferences.lockForPlan).not.toHaveBeenCalled();
      expect(plans.versions).toEqual([]);
      expect(plans.reorders).toEqual([]);
      expect(log).not.toContain('uow.commit');
    },
  );

  it('answers StalePlanWriteError, not the Goal refusal, for a stale version and a newly added archived Goal (AC-4, AC-7)', async () => {
    const { run, plans } = setup({
      version: 1,
      goals: [...SUBSTANTIVE, { goalId: 'g-new', plannedAttention: 5 }],
      refusals: [['g-new', 'goal_archived']],
    });
    plans.locked = { planId: PLAN, version: 2 };

    expect(await caught(run)).toBeInstanceOf(StalePlanWriteError);
  });

  it('ignores a refusal of a Goal of the Current version and still saves (AC-5, D-06-17)', async () => {
    const { run, plans } = setup({
      refusals: [
        ['g-a', 'goal_completed'],
        ['g-b', 'project_archived'],
        ['g-c', 'goal_archived'],
      ],
    });

    await expect(run()).resolves.toBe(READ);

    expect(plans.versions).toHaveLength(1);
    expect(plans.versions[0]!.input.goals).toEqual(SUBSTANTIVE);
  });

  it('ignores a retained refusal in an order-only save too (AC-5)', async () => {
    const { run, plans } = setup({
      goals: ORDER_ONLY,
      refusals: [['g-a', 'goal_archived']],
    });

    await expect(run()).resolves.toBe(READ);

    expect(plans.reorders).toHaveLength(1);
  });

  it('refuses a newly added Goal with its request index, and lists no retained Goal (AC-5)', async () => {
    const goals: PlanGoal[] = [
      { goalId: 'g-a', plannedAttention: 30 },
      { goalId: 'g-new', plannedAttention: 10 },
      { goalId: 'g-c', plannedAttention: 40 },
    ];
    const { run, plans, assembler, log } = setup({
      goals,
      refusals: [
        ['g-new', 'goal_archived'],
        ['g-a', 'goal_completed'],
      ],
    });

    const error = await caught(run);

    expect(error).toBeInstanceOf(PlanGoalsNotEligibleError);
    expect((error as PlanGoalsNotEligibleError).goals).toEqual([
      { index: 1, reason: 'goal_archived' },
    ]);
    expect(plans.versions).toEqual([]);
    expect(plans.reorders).toEqual([]);
    expect(assembler.assemble).not.toHaveBeenCalled();
    expect(log).not.toContain('uow.commit');
  });

  it('names every refused new Goal, ascending by request index, whatever the order of the answer (AC-5)', async () => {
    const goals: PlanGoal[] = [
      { goalId: 'g-n2', plannedAttention: 10 },
      { goalId: 'g-a', plannedAttention: 30 },
      { goalId: 'g-n1', plannedAttention: 10 },
    ];
    const { run } = setup({
      goals,
      refusals: [
        ['g-n1', 'goal_completed'],
        ['g-n2', 'project_archived'],
      ],
    });

    const error = await caught(run);

    expect((error as PlanGoalsNotEligibleError).goals).toEqual([
      { index: 0, reason: 'project_archived' },
      { index: 2, reason: 'goal_completed' },
    ]);
  });

  it('treats a Goal dropped by an earlier version as new: it is refused when ineligible (AC-5, D-06-17)', async () => {
    const goals: PlanGoal[] = [
      { goalId: 'g-a', plannedAttention: 30 },
      { goalId: 'g-d', plannedAttention: 10 },
    ];
    const { run } = setup({ goals, refusals: [['g-d', 'goal_archived']] });

    const error = await caught(run);

    expect(error).toBeInstanceOf(PlanGoalsNotEligibleError);
    expect((error as PlanGoalsNotEligibleError).goals).toEqual([
      { index: 1, reason: 'goal_archived' },
    ]);
  });

  it('throws StalePlanWriteError when addVersion lost the plan, and does not reorder (AC-4, ADR-012)', async () => {
    const { run, plans, assembler, log } = setup();
    plans.versionStored = false;

    expect(await caught(run)).toBeInstanceOf(StalePlanWriteError);

    expect(plans.reorders).toEqual([]);
    expect(assembler.assemble).not.toHaveBeenCalled();
    expect(log).not.toContain('uow.commit');
  });

  it.each([
    ['2026-03-09', WeekInPastError],
    ['2026-04-20', WeekBeyondPlanningRangeError],
  ])(
    'refuses the week %s before assertOpen, any lock or write (AC-6)',
    async (week, error) => {
      const { run, log, weekLock, plans, goalReferences } = setup({ week });

      expect(await caught(run)).toBeInstanceOf(error);

      expect(weekLock.assertOpen).not.toHaveBeenCalled();
      expect(plans.locks).toEqual([]);
      expect(goalReferences.lockForPlan).not.toHaveBeenCalled();
      expect(log).not.toContain('uow.commit');
    },
  );

  it.each([
    ['the current Monday', CURRENT],
    ['the last plannable Monday', LAST_PLANNABLE],
  ])('accepts %s (AC-1, AC-6)', async (_name, week) => {
    const { run, plans } = setup({ week });

    await run();

    expect(plans.versions).toHaveLength(1);
  });

  it('reads the position of the week for the caller Workspace in the one transaction (AC-6)', async () => {
    const { run, weekCalendar, planningRange, txs } = setup();

    await run();

    expect(weekCalendar.positionOf.mock.calls[0]!.slice(0, 2)).toEqual([
      WORKSPACE,
      WEEK,
    ]);
    expect(weekCalendar.positionOf.mock.calls[0]![2]).toBe(txs[0]);
    expect(planningRange.from).toHaveBeenCalledWith(CURRENT);
  });

  it('stops at the first failing refOf: no position, week lock or plan lock follows (AC-7)', async () => {
    const error = new WorkspaceAccessDeniedError();
    const { run, log, goalReferences, plans } = setup({
      refOfFails: { goalId: 'g-c', error },
    });

    await expect(run()).rejects.toBe(error);

    expect(goalReferences.refOf).toHaveBeenCalledTimes(2);
    expect(log).not.toContain('positionOf');
    expect(log).not.toContain('assertOpen');
    expect(plans.locks).toEqual([]);
  });

  it('lets a refOf refusal win over a past week (AC-7)', async () => {
    const error = new WorkspaceAccessDeniedError();
    const { run, weekLock } = setup({
      week: '2026-03-09',
      refOfFails: { goalId: 'g-a', error },
    });

    await expect(run()).rejects.toBe(error);

    expect(weekLock.assertOpen).not.toHaveBeenCalled();
  });

  it('rethrows WeekFinalizedError unchanged before the plan is read (AC-6, AC-7)', async () => {
    const error = new WeekFinalizedError(WEEK);
    const { run, plans, goalReferences } = setup({ assertOpenFails: error });

    await expect(run()).rejects.toBe(error);

    expect(plans.locks).toEqual([]);
    expect(goalReferences.lockForPlan).not.toHaveBeenCalled();
  });

  it('lets a range refusal win over a finalized week, a stale version and an ineligible Goal (AC-7)', async () => {
    const { run, plans } = setup({
      week: '2026-03-09',
      version: 5,
      assertOpenFails: new WeekFinalizedError('2026-03-09'),
      refusals: [['g-a', 'goal_archived']],
    });
    plans.locked = { planId: PLAN, version: 2 };

    expect(await caught(run)).toBeInstanceOf(WeekInPastError);
  });

  it('lets a finalized week win over a stale version (AC-7)', async () => {
    const error = new WeekFinalizedError(WEEK);
    const { run, plans } = setup({ version: 9, assertOpenFails: error });
    plans.locked = { planId: PLAN, version: 2 };

    await expect(run()).rejects.toBe(error);
  });
});

describe('SavePlanChanges without the request DTO (US-06-25-api AC-3)', () => {
  it.each<[string, PlanGoal[], 'goal_count' | 'total_above_max']>([
    ['no Goal', [], 'goal_count'],
    [
      'six Goals',
      ['a', 'b', 'c', 'd', 'e', 'f'].map((goalId) => ({
        goalId,
        plannedAttention: 10,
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
    'rejects %s before any port is called (AC-3, BR-019, D-06-34)',
    async (_name, broken, reason) => {
      const { run, log } = setup({ goals: broken });

      const error = await caught(run);

      expect(error).toBeInstanceOf(PlanLimitsBrokenError);
      expect((error as PlanLimitsBrokenError).reason).toBe(reason);
      expect(log).toEqual([]);
    },
  );
});
