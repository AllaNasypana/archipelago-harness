import { vi } from 'vitest';
import type { TransactionContext } from '../../../common/unit-of-work.js';
import { PassThroughUnitOfWork } from '../../../../test/support/identity-fakes.js';
import type {
  GoalReferences,
  GoalSummary,
} from '../../goals/contracts/index.js';
import type { WeekCalendar } from '../../weeks/contracts/index.js';
import type { CallerWorkspace } from '../../workspaces/contracts/index.js';
import { GetWeeklyPlan } from './get-weekly-plan.js';
import { WeeklyPlanAssembler } from './weekly-plan-assembler.js';
import {
  WeeklyPlanRepository,
  type PlanGoal,
  type StoredPlan,
} from './weekly-plan-repository.js';

const WEEK = '2026-03-16';
const USER = 'user-1';
const WORKSPACE = 'ws-1';
const ZONE = 'Europe/Kyiv';
const CONFIRMED = new Date('2026-03-18T12:00:00.123Z');
const caller = { userId: USER, workspaceId: WORKSPACE };

const summary = (
  id: string,
  patch: Partial<GoalSummary> = {},
): GoalSummary => ({
  id,
  name: `Live ${id}`,
  archived: false,
  completed: false,
  project: { id: `p-${id}`, name: `Project ${id}`, archived: false },
  ...patch,
});

class FakePlans extends WeeklyPlanRepository {
  readonly reads: {
    query: Parameters<WeeklyPlanRepository['findCurrent']>[0];
    tx: TransactionContext;
  }[] = [];
  stored: StoredPlan | null = null;
  writes = 0;

  findCurrent(
    query: Parameters<WeeklyPlanRepository['findCurrent']>[0],
    tx: TransactionContext,
  ): Promise<StoredPlan | null> {
    this.reads.push({ query, tx });
    return Promise.resolve(this.stored);
  }

  createFirst(): Promise<StoredPlan | null> {
    this.writes += 1;
    return Promise.reject(new Error('a read must not write'));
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
}

function setup(
  options: { goals?: PlanGoal[]; summaries?: GoalSummary[] } = {},
) {
  const log: string[] = [];
  const txs: TransactionContext[] = [];
  const callerWorkspace = {
    of: vi.fn((_userId: string, tx: TransactionContext) => {
      txs.push(tx);
      return Promise.resolve({ workspaceId: WORKSPACE });
    }),
  };
  const weeks = {
    weekOf: vi.fn(
      (_workspaceId: string, date: string, tx: TransactionContext) => {
        txs.push(tx);
        return Promise.resolve({ weekStart: date, timeZone: ZONE });
      },
    ),
  };
  const goalReferences = {
    summariesOf: vi.fn((ref: { goalIds: string[] }, tx: TransactionContext) => {
      txs.push(tx);
      const known = new Map(
        (options.summaries ?? []).map((item) => [item.id, item] as const),
      );
      return Promise.resolve(
        new Map(ref.goalIds.map((id) => [id, known.get(id) ?? summary(id)])),
      );
    }),
  };
  const plans = new FakePlans();
  if (options.goals) {
    plans.stored = {
      weekStart: WEEK,
      version: 1,
      confirmedAt: CONFIRMED,
      goals: options.goals,
    };
  }
  const assembler = new WeeklyPlanAssembler(
    weeks as unknown as WeekCalendar,
    goalReferences as unknown as GoalReferences,
  );
  const useCase = new GetWeeklyPlan(
    new PassThroughUnitOfWork(log),
    callerWorkspace as unknown as CallerWorkspace,
    plans,
    assembler,
  );
  return {
    log,
    txs,
    plans,
    weeks,
    goalReferences,
    callerWorkspace,
    run: () => useCase.execute({ userId: USER, week: WEEK }),
  };
}

const goalsOf = (...allocations: number[]): PlanGoal[] =>
  allocations.map((plannedAttention, index) => ({
    goalId: `g-${index + 1}`,
    plannedAttention,
  }));

describe('GetWeeklyPlan (US-06-03-api AC-1, AC-2, AC-3, AC-5)', () => {
  it('answers plan null with the week and its zone, reading no Goal and writing nothing (AC-1)', async () => {
    const { run, plans, goalReferences, weeks } = setup();

    await expect(run()).resolves.toEqual({
      weekStart: WEEK,
      timeZone: ZONE,
      plan: null,
    });

    expect(weeks.weekOf).toHaveBeenCalledTimes(1);
    expect(goalReferences.summariesOf).not.toHaveBeenCalled();
    expect(plans.writes).toBe(0);
  });

  it('reads the week of the caller Workspace in the one transaction (AC-5)', async () => {
    const { run, log, txs, plans, callerWorkspace, weeks, goalReferences } =
      setup({ goals: goalsOf(40, 30, 20) });

    await run();

    expect(log).toEqual(['uow.begin', 'uow.commit']);
    expect(callerWorkspace.of).toHaveBeenCalledWith(USER, expect.anything());
    expect(plans.reads.map((read) => read.query)).toEqual([
      { workspaceId: WORKSPACE, weekStart: WEEK },
    ]);
    expect(weeks.weekOf.mock.calls[0]!.slice(0, 2)).toEqual([WORKSPACE, WEEK]);
    expect(goalReferences.summariesOf.mock.calls[0]![0]).toEqual({
      goalIds: ['g-1', 'g-2', 'g-3'],
      caller,
    });
    expect(new Set(txs).size).toBe(1);
    expect(plans.reads[0]!.tx).toBe(txs[0]);
  });

  it('merges the live Goal summaries into the stored rows in plan order, keeping the stored allocation (AC-2, AC-3)', async () => {
    const { run } = setup({
      goals: goalsOf(40, 30, 20),
      summaries: [
        summary('g-1'),
        summary('g-2', { completed: true }),
        summary('g-3', {
          archived: true,
          project: { id: 'p-x', name: 'Old', archived: true },
        }),
      ],
    });

    const read = await run();

    expect(read).toEqual({
      weekStart: WEEK,
      timeZone: ZONE,
      plan: {
        version: 1,
        confirmedAt: CONFIRMED,
        goals: [
          {
            goalId: 'g-1',
            plannedAttention: 40,
            name: 'Live g-1',
            completed: false,
            archived: false,
            project: { id: 'p-g-1', name: 'Project g-1', archived: false },
          },
          {
            goalId: 'g-2',
            plannedAttention: 30,
            name: 'Live g-2',
            completed: true,
            archived: false,
            project: { id: 'p-g-2', name: 'Project g-2', archived: false },
          },
          {
            goalId: 'g-3',
            plannedAttention: 20,
            name: 'Live g-3',
            completed: false,
            archived: true,
            project: { id: 'p-x', name: 'Old', archived: true },
          },
        ],
        totalPlannedAttention: 90,
        unallocated: 10,
        needsReview: true,
      },
    });
  });

  it('carries the version of the stored plan (AC-2)', async () => {
    const setupResult = setup({ goals: goalsOf(50) });
    setupResult.plans.stored!.version = 3;

    await expect(setupResult.run()).resolves.toMatchObject({
      plan: { version: 3 },
    });
  });

  it.each([
    [[40, 30, 20], 90, 10, true],
    [[100], 100, 0, false],
    [[60, 40], 100, 0, false],
  ])(
    'derives the totals of %j: total %i, unallocated %i, needsReview %s (AC-2)',
    async (allocations, total, unallocated, needsReview) => {
      const { run } = setup({ goals: goalsOf(...allocations) });

      await expect(run()).resolves.toMatchObject({
        plan: {
          totalPlannedAttention: total,
          unallocated,
          needsReview,
        },
      });
    },
  );

  it('fails with a plain Error when a Goal of the stored plan is missing, never a 4xx error (AC-2)', async () => {
    const { run, goalReferences } = setup({ goals: goalsOf(50) });
    goalReferences.summariesOf.mockRejectedValueOnce(
      new Error('Goal g-1 is missing'),
    );

    await expect(run()).rejects.toThrow('Goal g-1 is missing');
  });
});
