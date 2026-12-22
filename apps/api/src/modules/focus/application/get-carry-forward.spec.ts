import { vi } from 'vitest';
import type { TransactionContext } from '../../../common/unit-of-work.js';
import { weekReadSetup } from '../../../../test/support/week-use-case-fakes.js';
import type {
  GoalReferences,
  GoalSummary,
} from '../../goals/contracts/index.js';
import { GetCarryForward } from './get-carry-forward.js';
import { PlanningRange } from './planning-range.js';
import { WeeklyPlanAssembler } from './weekly-plan-assembler.js';
import {
  WeeklyPlanRepository,
  type StoredPlan,
} from './weekly-plan-repository.js';

const NOW = new Date('2026-03-18T12:00:00Z');
const C = '2026-03-16';
const UTC = [{ timeZone: 'UTC', effectiveFromWeek: '2000-01-03' }];
const CONFIRMED = new Date('2026-03-10T09:00:00.000Z');

const summary = (id: string): GoalSummary => ({
  id,
  name: `Live ${id}`,
  archived: false,
  completed: false,
  project: { id: `p-${id}`, name: `Project ${id}`, archived: false },
});

const planOf = (weekStart: string, version = 1): StoredPlan => ({
  weekStart,
  version,
  confirmedAt: CONFIRMED,
  goals: [
    { goalId: 'g-3', plannedAttention: 40 },
    { goalId: 'g-1', plannedAttention: 30 },
  ],
});

class FakePlans extends WeeklyPlanRepository {
  findCurrentContaining() {
    return Promise.reject(new Error('unused'));
  }

  readonly reads: {
    query: Parameters<WeeklyPlanRepository['findCurrent']>[0];
    tx: TransactionContext;
  }[] = [];
  writes = 0;

  constructor(readonly byWeek: Map<string, StoredPlan>) {
    super();
  }

  findCurrent(
    query: Parameters<WeeklyPlanRepository['findCurrent']>[0],
    tx: TransactionContext,
  ): Promise<StoredPlan | null> {
    this.reads.push({ query, tx });
    return Promise.resolve(this.byWeek.get(query.weekStart) ?? null);
  }

  createFirst(): Promise<StoredPlan | null> {
    this.writes += 1;
    return Promise.reject(new Error('a read must not write'));
  }

  lockForSave(): Promise<never> {
    this.writes += 1;
    return Promise.reject(new Error('a read must not lock'));
  }

  addVersion(): Promise<never> {
    this.writes += 1;
    return Promise.reject(new Error('a read must not write'));
  }

  findVersions(): Promise<never> {
    return Promise.reject(new Error('unused'));
  }

  reorder(): Promise<never> {
    this.writes += 1;
    return Promise.reject(new Error('a read must not write'));
  }
}

function setup(
  options: {
    planned?: StoredPlan[];
    history?: { timeZone: string; effectiveFromWeek: string }[];
  } = {},
) {
  const base = weekReadSetup({ now: NOW, history: options.history ?? UTC });
  const [unitOfWork, callerWorkspace, weekCalendar] = base.collaborators;
  const goalReferences = {
    summariesOf: vi.fn((ref: { goalIds: string[] }) =>
      Promise.resolve(new Map(ref.goalIds.map((id) => [id, summary(id)]))),
    ),
  };
  const plans = new FakePlans(
    new Map((options.planned ?? []).map((plan) => [plan.weekStart, plan])),
  );
  const useCase = new GetCarryForward(
    unitOfWork,
    callerWorkspace,
    weekCalendar,
    new PlanningRange(weekCalendar),
    plans,
    new WeeklyPlanAssembler(
      weekCalendar,
      goalReferences as unknown as GoalReferences,
    ),
  );
  return {
    ...base,
    plans,
    goalReferences,
    run: (week: string) => useCase.execute({ userId: base.userId, week }),
  };
}

describe('GetCarryForward (US-06-09-api AC-1, AC-2, AC-4, AC-5, AC-6)', () => {
  it('answers the Current plan of the preceding week for a plannable unplanned week (AC-1)', async () => {
    const { run, goalReferences } = setup({
      planned: [planOf('2026-03-09', 2)],
    });

    const read = await run('2026-03-16');

    expect(read).toEqual({
      weekStart: '2026-03-09',
      timeZone: 'UTC',
      plan: {
        version: 2,
        confirmedAt: CONFIRMED,
        goals: [
          expect.objectContaining({
            goalId: 'g-3',
            plannedAttention: 40,
            causesNeedsReview: false,
          }),
          expect.objectContaining({
            goalId: 'g-1',
            plannedAttention: 30,
            causesNeedsReview: false,
          }),
        ],
        totalPlannedAttention: 70,
        unallocated: 30,
        needsReview: true,
        needsReviewReasons: ['unallocated'],
      },
    });
    expect(goalReferences.summariesOf).toHaveBeenCalledTimes(1);
  });

  it('answers the zone of the preceding week, not of the asked week (AC-1)', async () => {
    const { run } = setup({
      planned: [planOf(C)],
      history: [
        ...UTC,
        { timeZone: 'Asia/Tokyo', effectiveFromWeek: '2026-03-23' },
      ],
    });

    await expect(run('2026-03-23')).resolves.toMatchObject({
      weekStart: C,
      timeZone: 'UTC',
    });
  });

  it('answers plan null with the preceding Monday and its zone when that week has no plan, even if an older week has one, asking only the asked week and the source (AC-2)', async () => {
    const { run, plans, workspaceId, goalReferences } = setup({
      planned: [planOf('2026-03-02')],
    });

    await expect(run('2026-03-16')).resolves.toEqual({
      weekStart: '2026-03-09',
      timeZone: 'UTC',
      plan: null,
    });

    expect(plans.reads.map((read) => read.query)).toEqual([
      { workspaceId, weekStart: '2026-03-16' },
      { workspaceId, weekStart: '2026-03-09' },
    ]);
    expect(goalReferences.summariesOf).not.toHaveBeenCalled();
  });

  it('answers plan null and does not read the source when the asked week already has a plan (AC-5)', async () => {
    const { run, plans, workspaceId } = setup({
      planned: [planOf('2026-03-23'), planOf(C)],
    });

    await expect(run('2026-03-23')).resolves.toEqual({
      weekStart: C,
      timeZone: 'UTC',
      plan: null,
    });

    expect(plans.reads.map((read) => read.query)).toEqual([
      { workspaceId, weekStart: '2026-03-23' },
    ]);
  });

  it.each([
    ['current - 1', '2026-03-09', '2026-03-02', false],
    ['current', '2026-03-16', '2026-03-09', true],
    ['current + 4', '2026-04-13', '2026-04-06', true],
    ['current + 5', '2026-04-20', '2026-04-13', false],
  ])(
    'with a plan in the preceding week of %s, carries it only inside the planning range (AC-5)',
    async (_name, week, source, carried) => {
      const { run, plans } = setup({
        planned: [planOf(source)],
      });

      const read = await run(week);

      expect(read.weekStart).toBe(source);
      expect(read.timeZone).toBe('UTC');
      expect(read.plan === null).toBe(!carried);
      if (!carried) {
        expect(plans.reads.map((r) => r.query.weekStart)).not.toContain(source);
      }
    },
  );

  it('moves the range with the clock: the old current week is past a week later (AC-5)', async () => {
    const { run, clock } = setup({ planned: [planOf('2026-03-09')] });
    clock.set(new Date('2026-03-23T00:00:00Z'));

    await expect(run(C)).resolves.toMatchObject({ plan: null });
  });

  it('reads both weeks for the caller Workspace in the one transaction and writes nothing (AC-4, AC-6)', async () => {
    const { run, plans, log, lookups, workspaceId, userId } = setup({
      planned: [planOf('2026-03-09')],
    });

    await run('2026-03-16');

    expect(log).toEqual(['uow.begin', 'uow.commit']);
    expect(lookups.map((lookup) => lookup.userId)).toEqual([userId]);
    expect(plans.reads).toHaveLength(2);
    for (const read of plans.reads) {
      expect(read.query.workspaceId).toBe(workspaceId);
      expect(read.tx).toBe(lookups[0]!.tx);
    }
    expect(plans.writes).toBe(0);
  });
});
