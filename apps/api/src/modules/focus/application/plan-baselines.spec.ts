import type { TransactionContext } from '../../../common/unit-of-work.js';
import { PlanBaselines } from './plan-baselines.js';
import {
  WeeklyPlanRepository,
  type PlanGoal,
  type StoredPlanHistory,
} from './weekly-plan-repository.js';

const WEEK = '2026-03-16';
const tx = { marker: 'tx' } as unknown as TransactionContext;
const goal = (goalId: string, plannedAttention: number): PlanGoal => ({
  goalId,
  plannedAttention,
});

class FakePlans extends WeeklyPlanRepository {
  findCurrentContaining() {
    return Promise.reject(new Error('unused'));
  }

  reads: { query: { workspaceId: string; weekStart: string }; tx: unknown }[] =
    [];
  stored: StoredPlanHistory | null = null;

  findVersions(
    query: { workspaceId: string; weekStart: string },
    t: TransactionContext,
  ): Promise<StoredPlanHistory | null> {
    this.reads.push({ query, tx: t });
    return Promise.resolve(this.stored);
  }
  findCurrent(): Promise<never> {
    return Promise.reject(new Error('baselines use findVersions'));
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

/** Newest first, as `findVersions` answers; `lists[0]` is version 1. */
const historyOf = (...lists: PlanGoal[][]): StoredPlanHistory => ({
  weekStart: WEEK,
  version: lists.length,
  versions: lists
    .map((goals, index) => ({
      number: index + 1,
      confirmedAt: new Date(`2026-03-1${index + 8}T12:00:00.000Z`),
      goals,
    }))
    .reverse(),
});

describe('PlanBaselines.of (unit, US-06-11-api AC-3)', () => {
  it('answers the version numbered 1 as original and the version numbered as the plan version as current, among three (AC-3)', async () => {
    const plans = new FakePlans();
    plans.stored = historyOf(
      [goal('c', 40), goal('a', 30), goal('b', 20)],
      [goal('a', 35), goal('c', 40), goal('d', 10)],
      [goal('d', 50), goal('a', 35)],
    );

    const read = await new PlanBaselines(plans).of(
      { workspaceId: 'ws-1', weekStart: WEEK },
      tx,
    );

    expect(read).toEqual({
      original: {
        number: 1,
        goals: [goal('c', 40), goal('a', 30), goal('b', 20)],
      },
      current: { number: 3, goals: [goal('d', 50), goal('a', 35)] },
    });
  });

  it('keeps the Goals in the order the repository gives, the dropped Goal after the members (AC-3)', async () => {
    const plans = new FakePlans();
    plans.stored = historyOf(
      [goal('a', 30), goal('c', 40), goal('b', 20)],
      [goal('a', 35), goal('c', 40)],
    );

    const read = await new PlanBaselines(plans).of(
      { workspaceId: 'ws-1', weekStart: WEEK },
      tx,
    );

    expect(read!.original.goals.map((g) => g.goalId)).toEqual(['a', 'c', 'b']);
    expect(read!.current.goals.map((g) => g.goalId)).toEqual(['a', 'c']);
  });

  it('answers the same content for original and current when the plan has one version (AC-3)', async () => {
    const plans = new FakePlans();
    plans.stored = historyOf([goal('a', 40), goal('b', 30)]);

    const read = await new PlanBaselines(plans).of(
      { workspaceId: 'ws-1', weekStart: WEEK },
      tx,
    );

    expect(read!.original).toEqual({
      number: 1,
      goals: [goal('a', 40), goal('b', 30)],
    });
    expect(read!.current).toEqual(read!.original);
  });

  it('answers null without a confirmed plan (AC-3, AC-5)', async () => {
    const plans = new FakePlans();

    await expect(
      new PlanBaselines(plans).of({ workspaceId: 'ws-1', weekStart: WEEK }, tx),
    ).resolves.toBeNull();
  });

  it('reads once, with the Workspace, the week and the transaction it was given (AC-3)', async () => {
    const plans = new FakePlans();
    plans.stored = historyOf([goal('a', 40)]);

    await new PlanBaselines(plans).of(
      { workspaceId: 'ws-1', weekStart: WEEK },
      tx,
    );

    expect(plans.reads).toEqual([
      { query: { workspaceId: 'ws-1', weekStart: WEEK }, tx },
    ]);
  });
});
