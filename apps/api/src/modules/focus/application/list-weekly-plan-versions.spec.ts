import { vi } from 'vitest';
import type { TransactionContext } from '../../../common/unit-of-work.js';
import { PassThroughUnitOfWork } from '../../../../test/support/identity-fakes.js';
import type {
  GoalReferences,
  GoalSummary,
} from '../../goals/contracts/index.js';
import type { WeekCalendar, WeekKind } from '../../weeks/contracts/index.js';
import type { CallerWorkspace } from '../../workspaces/contracts/index.js';
import { ListWeeklyPlanVersions } from './list-weekly-plan-versions.js';
import { WeeklyPlanAssembler } from './weekly-plan-assembler.js';
import {
  WeeklyPlanRepository,
  type PlanGoal,
  type StoredPlanHistory,
  type StoredPlanVersion,
} from './weekly-plan-repository.js';

const WEEK = '2026-03-16';
const utcDay = (date: string) => {
  const start = new Date(`${date}T00:00:00.000Z`);
  return { start, end: new Date(start.getTime() + 24 * 60 * 60 * 1000) };
};
const USER = 'user-1';
const WORKSPACE = 'ws-1';
const ZONE = 'Europe/Kyiv';
const caller = { userId: USER, workspaceId: WORKSPACE };
const AT = [
  new Date('2026-03-18T12:00:00.123Z'),
  new Date('2026-03-19T09:30:00.456Z'),
  new Date('2026-03-20T10:45:00.789Z'),
];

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
  findCurrentContaining() {
    return Promise.reject(new Error('unused'));
  }

  readonly reads: {
    query: Parameters<WeeklyPlanRepository['findVersions']>[0];
    tx: TransactionContext;
  }[] = [];
  stored: StoredPlanHistory | null = null;

  findVersions(
    query: Parameters<WeeklyPlanRepository['findVersions']>[0],
    tx: TransactionContext,
  ): Promise<StoredPlanHistory | null> {
    this.reads.push({ query, tx });
    return Promise.resolve(this.stored);
  }

  findCurrent(): Promise<never> {
    return Promise.reject(new Error('the read of versions uses findVersions'));
  }

  createFirst(): Promise<never> {
    return Promise.reject(new Error('a read must not write'));
  }

  lockForSave(): Promise<never> {
    return Promise.reject(new Error('a read must not lock'));
  }

  addVersion(): Promise<never> {
    return Promise.reject(new Error('a read must not write'));
  }

  reorder(): Promise<never> {
    return Promise.reject(new Error('a read must not write'));
  }
}

/** Versions newest first; `goalLists[0]` is version 1, the last is the Current version. */
const historyOf = (...goalLists: PlanGoal[][]): StoredPlanHistory => ({
  weekStart: WEEK,
  version: goalLists.length,
  versions: goalLists
    .map((goals, index): StoredPlanVersion => ({
      number: index + 1,
      confirmedAt: AT[index]!,
      goals,
    }))
    .reverse(),
});

const goal = (goalId: string, plannedAttention: number): PlanGoal => ({
  goalId,
  plannedAttention,
});

function setup(
  options: {
    history?: StoredPlanHistory;
    summaries?: GoalSummary[];
    kind?: WeekKind;
    completions?: Record<string, Date>;
  } = {},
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
    positionOf: vi.fn(
      (_workspaceId: string, date: string, tx: TransactionContext) => {
        txs.push(tx);
        return Promise.resolve({
          weekStart: date,
          weekEnd: '2026-03-22',
          timeZone: ZONE,
          kind: options.kind ?? 'current',
          currentWeekStart: WEEK,
        });
      },
    ),
    dayBounds: vi.fn(
      (_workspaceId: string, date: string, tx: TransactionContext) => {
        txs.push(tx);
        return Promise.resolve(utcDay(date));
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
  const goalReferencesAll = {
    ...goalReferences,
    latestCompletionsOf: vi.fn((_ref: unknown, tx: TransactionContext) => {
      txs.push(tx);
      return Promise.resolve(
        new Map(Object.entries(options.completions ?? {})),
      );
    }),
  };
  const plans = new FakePlans();
  plans.stored = options.history ?? null;
  const useCase = new ListWeeklyPlanVersions(
    new PassThroughUnitOfWork(log),
    callerWorkspace as unknown as CallerWorkspace,
    plans,
    new WeeklyPlanAssembler(
      weeks as unknown as WeekCalendar,
      goalReferencesAll as unknown as GoalReferences,
    ),
  );
  return {
    log,
    txs,
    plans,
    weeks,
    goalReferences: goalReferencesAll,
    callerWorkspace,
    run: () => useCase.execute({ userId: USER, week: WEEK }),
  };
}

describe('ListWeeklyPlanVersions (US-06-10-api AC-1, AC-2, AC-3, AC-5)', () => {
  it('asks the Workspace of the caller, then reads its versions in the one transaction (AC-1)', async () => {
    const { run, log, txs, plans, callerWorkspace, weeks } = setup({
      history: historyOf([goal('g-1', 50)]),
    });

    await run();

    expect(log).toEqual(['uow.begin', 'uow.commit']);
    expect(callerWorkspace.of).toHaveBeenCalledWith(USER, expect.anything());
    expect(plans.reads.map((read) => read.query)).toEqual([
      { workspaceId: WORKSPACE, weekStart: WEEK },
    ]);
    expect(weeks.positionOf).toHaveBeenCalledTimes(1);
    expect(weeks.positionOf.mock.calls[0]!.slice(0, 2)).toEqual([
      WORKSPACE,
      WEEK,
    ]);
    expect(new Set(txs).size).toBe(1);
    expect(plans.reads[0]!.tx).toBe(txs[0]);
  });

  it('answers version 0 and no items with the week and its zone, reading no Goal, for No Confirmed Plan (AC-3)', async () => {
    const { run, goalReferences, weeks } = setup();

    await expect(run()).resolves.toEqual({
      weekStart: WEEK,
      timeZone: ZONE,
      version: 0,
      versions: [],
    });

    expect(weeks.positionOf).toHaveBeenCalledTimes(1);
    expect(goalReferences.summariesOf).not.toHaveBeenCalled();
    expect(goalReferences.latestCompletionsOf).not.toHaveBeenCalled();
  });

  it('marks the only version both Original and Current (AC-1)', async () => {
    const { run } = setup({ history: historyOf([goal('g-1', 50)]) });

    const read = await run();

    expect(read.version).toBe(1);
    expect(read.versions).toHaveLength(1);
    expect(read.versions[0]).toMatchObject({
      number: 1,
      confirmedAt: AT[0],
      original: true,
      current: true,
    });
  });

  it('keeps the newest first, Original only on 1 and Current only on 3, with each confirmedAt (AC-1)', async () => {
    const { run } = setup({
      history: historyOf(
        [goal('g-1', 50)],
        [goal('g-1', 60)],
        [goal('g-1', 70)],
      ),
    });

    const read = await run();

    expect(read.version).toBe(3);
    expect(
      read.versions.map((v) => [
        v.number,
        v.original,
        v.current,
        v.confirmedAt,
      ]),
    ).toEqual([
      [3, false, true, AT[2]],
      [2, false, false, AT[1]],
      [1, true, false, AT[0]],
    ]);
  });

  it('marks Current by the stored plan version, not by the highest number alone (AC-1, D-06-16)', async () => {
    const history = historyOf([goal('g-1', 50)], [goal('g-1', 60)]);
    const { run } = setup({ history: { ...history, version: 2 } });

    const read = await run();

    expect(read.versions.filter((v) => v.current).map((v) => v.number)).toEqual(
      [2],
    );
  });

  it('reads the live Goal summaries once, over the distinct union of the Goal IDs of all versions (AC-2)', async () => {
    const { run, goalReferences } = setup({
      history: historyOf(
        [goal('g-1', 40), goal('g-2', 30), goal('g-3', 20)],
        [goal('g-1', 40), goal('g-4', 10)],
        [goal('g-4', 50), goal('g-1', 35)],
      ),
    });

    await run();

    expect(goalReferences.summariesOf).toHaveBeenCalledTimes(1);
    const ref = goalReferences.summariesOf.mock.calls[0]![0];
    expect(ref).toMatchObject({ caller });
    expect([...ref.goalIds].sort()).toEqual(['g-1', 'g-2', 'g-3', 'g-4']);
  });

  it('keeps each version its stored allocations and Goal order, with the live name and state of every Goal (AC-2, AC-5)', async () => {
    const { run } = setup({
      history: historyOf(
        [goal('g-1', 40), goal('g-2', 30)],
        [goal('g-2', 25), goal('g-1', 45)],
      ),
      summaries: [
        summary('g-1', { name: 'Renamed', completed: true }),
        summary('g-2', {
          archived: true,
          project: { id: 'p-x', name: 'Old', archived: true },
        }),
      ],
    });

    const read = await run();

    const [second, first] = read.versions;
    expect(first!.goals).toEqual([
      {
        goalId: 'g-1',
        plannedAttention: 40,
        name: 'Renamed',
        completed: true,
        archived: false,
        project: { id: 'p-g-1', name: 'Project g-1', archived: false },
        causesNeedsReview: false,
      },
      {
        goalId: 'g-2',
        plannedAttention: 30,
        name: 'Live g-2',
        completed: false,
        archived: true,
        project: { id: 'p-x', name: 'Old', archived: true },
        causesNeedsReview: false,
      },
    ]);
    expect(second!.goals.map((g) => [g.goalId, g.plannedAttention])).toEqual([
      ['g-2', 25],
      ['g-1', 45],
    ]);
    expect(second!.goals.map((g) => g.name)).toEqual(['Live g-2', 'Renamed']);
    expect(second!.goals.map((g) => g.causesNeedsReview)).toEqual([true, true]);
  });

  it.each([
    [[40, 30, 20], 90, 10, true, ['unallocated']],
    [[100], 100, 0, false, []],
    [[60, 40], 100, 0, false, []],
  ])(
    'derives the totals of each version from its own allocations %j: total %i, unallocated %i, needsReview %s, reasons %j (AC-2)',
    async (allocations, total, unallocated, needsReview, reasons) => {
      const { run } = setup({
        history: historyOf(
          [goal('g-1', 10)],
          allocations.map((value, index) => goal(`g-${index + 1}`, value)),
        ),
      });

      const read = await run();

      expect(read.versions[0]).toMatchObject({
        totalPlannedAttention: total,
        unallocated,
        needsReview,
        needsReviewReasons: reasons,
      });
      expect(read.versions[1]).toMatchObject({
        totalPlannedAttention: 10,
        unallocated: 90,
        needsReview: true,
        needsReviewReasons: ['unallocated'],
      });
    },
  );

  it('fails with a plain Error when a Goal of a version is missing, never a 4xx error (AC-2)', async () => {
    const { run, goalReferences } = setup({
      history: historyOf([goal('g-1', 50)]),
    });
    goalReferences.summariesOf.mockRejectedValueOnce(
      new Error('Goal g-1 is missing'),
    );

    await expect(run()).rejects.toThrow('Goal g-1 is missing');
  });

  it('marks only the current item for an inactive Goal; an earlier item follows its total (AC-1, AC-3)', async () => {
    const { run } = setup({
      history: historyOf([goal('g-1', 100)], [goal('g-1', 100)]),
      summaries: [summary('g-1', { archived: true })],
    });

    const read = await run();

    const [current, earlier] = read.versions;
    expect(current).toMatchObject({
      current: true,
      needsReview: true,
      needsReviewReasons: ['inactive_goals'],
    });
    expect(current!.goals.map((g) => g.causesNeedsReview)).toEqual([true]);
    expect(earlier).toMatchObject({
      current: false,
      needsReview: false,
      needsReviewReasons: [],
    });
    expect(earlier!.goals.map((g) => g.causesNeedsReview)).toEqual([false]);
  });

  it('judges every item by its total only in a past week (AC-3)', async () => {
    const { run, goalReferences, weeks } = setup({
      history: historyOf([goal('g-1', 60)], [goal('g-1', 100)]),
      kind: 'past',
      summaries: [summary('g-1', { archived: true })],
    });

    const read = await run();

    expect(read.versions.map((v) => v.needsReviewReasons)).toEqual([
      [],
      ['unallocated'],
    ]);
    expect(
      read.versions.flatMap((v) => v.goals.map((g) => g.causesNeedsReview)),
    ).toEqual([false, false]);
    expect(goalReferences.latestCompletionsOf).not.toHaveBeenCalled();
    expect(weeks.dayBounds).not.toHaveBeenCalled();
  });

  it('marks the current item of a future week (AC-1)', async () => {
    const { run } = setup({
      history: historyOf([goal('g-1', 100)]),
      kind: 'future',
      summaries: [
        summary('g-1', { project: { id: 'p', name: 'P', archived: true } }),
      ],
    });

    const read = await run();

    expect(read.versions[0]).toMatchObject({
      needsReviewReasons: ['inactive_goals'],
    });
  });

  it('reads no completion and no day bound without a Completed Goal in the current version (AC-1)', async () => {
    const { run, goalReferences, weeks } = setup({
      history: historyOf([goal('g-2', 50)], [goal('g-1', 100)]),
      summaries: [summary('g-2', { completed: true })],
    });

    await run();

    expect(goalReferences.latestCompletionsOf).not.toHaveBeenCalled();
    expect(weeks.dayBounds).not.toHaveBeenCalled();
  });

  it('exempts a Goal completed inside the week and names one completed before it (AC-2)', async () => {
    const { run } = setup({
      history: historyOf([goal('g-1', 50), goal('g-2', 50)]),
      summaries: [
        summary('g-1', { completed: true }),
        summary('g-2', { completed: true }),
      ],
      completions: {
        'g-1': new Date('2026-03-18T10:00:00.000Z'),
        'g-2': new Date('2026-03-10T10:00:00.000Z'),
      },
    });

    const read = await run();

    expect(read.versions[0]!.goals.map((g) => g.causesNeedsReview)).toEqual([
      false,
      true,
    ]);
  });
});
