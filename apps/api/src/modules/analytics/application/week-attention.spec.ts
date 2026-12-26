import { vi } from 'vitest';
import type { TransactionContext } from '../../../common/unit-of-work.js';
import type { ContributionMinutes } from '../../contributions/application/contribution-minutes.js';
import type {
  PlanBaseline,
  PlanBaselines,
} from '../../focus/application/plan-baselines.js';
import type {
  GoalReferences,
  GoalSummary,
} from '../../goals/contracts/index.js';
import type { WeekCalendar } from '../../weeks/contracts/index.js';
import { WeekAttention } from './week-attention.js';

const WEEK = '2026-03-09';
const NEXT = '2026-03-16';
const ZONE = 'Europe/Kyiv';
// What `weekOf` would answer: another zone, so a second resolution of the week is visible.
const OTHER_ZONE = 'Asia/Tokyo';
const caller = { userId: 'user-1', workspaceId: 'ws-1' };
const tx = { marker: 'caller-tx' } as unknown as TransactionContext;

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
const plan = (number: number, ...goals: [string, number][]): PlanBaseline => ({
  number,
  goals: goals.map(([goalId, plannedAttention]) => ({
    goalId,
    plannedAttention,
  })),
});

function setup(
  options: {
    minutes?: { goalId: string; minutes: number }[];
    baselines?: { original: PlanBaseline; current: PlanBaseline } | null;
    summaries?: GoalSummary[];
  } = {},
) {
  const txs: TransactionContext[] = [];
  const weeks = {
    weekOf: vi.fn((_ws: string, date: string, t: TransactionContext) => {
      txs.push(t);
      return Promise.resolve({ weekStart: date, timeZone: OTHER_ZONE });
    }),
    weekAfter: vi.fn((_week: string, _count: number) => NEXT),
  };
  const contributions = {
    byGoalAndDay: vi.fn((_query: object, t: TransactionContext) => {
      txs.push(t);
      return Promise.resolve(
        (options.minutes ?? []).map((row) => ({ ...row, date: WEEK })),
      );
    }),
  };
  const baselines = {
    of: vi.fn((_query: object, t: TransactionContext) => {
      txs.push(t);
      return Promise.resolve(options.baselines ?? null);
    }),
  };
  const goals = {
    summariesOf: vi.fn(
      (
        ref: { goalIds: string[]; caller: typeof caller },
        t: TransactionContext,
      ) => {
        txs.push(t);
        const known = new Map(
          (options.summaries ?? []).map((item) => [item.id, item] as const),
        );
        return Promise.resolve(
          new Map(ref.goalIds.map((id) => [id, known.get(id) ?? summary(id)])),
        );
      },
    ),
  };
  const attention = new WeekAttention(
    weeks as unknown as WeekCalendar,
    contributions as unknown as ContributionMinutes,
    baselines as unknown as PlanBaselines,
    goals as unknown as GoalReferences,
  );
  return {
    txs,
    weeks,
    contributions,
    baselines,
    goals,
    read: () =>
      attention.of({ caller, week: { weekStart: WEEK, timeZone: ZONE } }, tx),
  };
}

describe('WeekAttention.of (unit, US-06-11-api AC-1, AC-7)', () => {
  it('reads the week of the caller Workspace from the week start to the Monday after, in the caller transaction (AC-1, AC-7)', async () => {
    const t = setup({
      minutes: [{ goalId: 'a', minutes: 10 }],
      baselines: { original: plan(1, ['a', 40]), current: plan(1, ['a', 40]) },
    });

    await t.read();

    expect(t.weeks.weekOf).not.toHaveBeenCalled();
    expect(t.weeks.weekAfter).toHaveBeenCalledWith(WEEK, 1);
    expect(t.contributions.byGoalAndDay).toHaveBeenCalledWith(
      { workspaceId: 'ws-1', from: WEEK, before: NEXT },
      tx,
    );
    expect(t.baselines.of).toHaveBeenCalledWith(
      { workspaceId: 'ws-1', weekStart: WEEK },
      tx,
    );
    expect(t.txs.length).toBeGreaterThan(0);
    expect(t.txs.every((seen) => seen === tx)).toBe(true);
  });

  it('answers the week and zone passed in and the tracked minutes (AC-1)', async () => {
    const t = setup({
      minutes: [
        { goalId: 'a', minutes: 10 },
        { goalId: 'b', minutes: 25 },
      ],
    });

    const read = await t.read();

    expect(read).toMatchObject({
      weekStart: WEEK,
      timeZone: ZONE,
      trackedMinutes: 35,
      original: null,
      current: null,
    });
  });

  it('asks for the summaries once, over the distinct union of contributed and baseline Goals (AC-1)', async () => {
    const t = setup({
      minutes: [
        { goalId: 'a', minutes: 10 },
        { goalId: 'b', minutes: 20 },
      ],
      baselines: {
        original: plan(1, ['a', 40], ['c', 30]),
        current: plan(2, ['a', 40], ['d', 30]),
      },
    });

    await t.read();

    expect(t.goals.summariesOf).toHaveBeenCalledTimes(1);
    const ref = t.goals.summariesOf.mock.calls[0]![0];
    expect(ref.caller).toEqual(caller);
    expect([...ref.goalIds].sort()).toEqual(['a', 'b', 'c', 'd']);
    expect(t.goals.summariesOf.mock.calls[0]![1]).toBe(tx);
  });

  it('does not ask for summaries when there are no Contributions and no plan (AC-1)', async () => {
    const t = setup();

    const read = await t.read();

    expect(t.goals.summariesOf).not.toHaveBeenCalled();
    expect(read).toEqual({
      weekStart: WEEK,
      timeZone: ZONE,
      trackedMinutes: 0,
      goals: [],
      original: null,
      current: null,
      dayMinutes: [],
    });
  });

  it('asks for the summaries of a plan that has no Contributions (AC-1, AC-4)', async () => {
    const t = setup({
      baselines: { original: plan(1, ['a', 40]), current: plan(1, ['a', 40]) },
    });

    const read = await t.read();

    expect(t.goals.summariesOf).toHaveBeenCalledTimes(1);
    expect(read.original!.goals[0]).toMatchObject({
      goalId: 'a',
      name: 'Live a',
      minutes: 0,
      actual: null,
    });
  });

  it('joins the live name, completed, archived and project state to every kind of Goal row (AC-1)', async () => {
    const t = setup({
      minutes: [
        { goalId: 'a', minutes: 30 },
        { goalId: 'b', minutes: 10 },
      ],
      baselines: { original: plan(1, ['a', 40]), current: plan(1, ['a', 40]) },
      summaries: [
        summary('a', { name: 'Renamed', archived: true }),
        summary('b', {
          completed: true,
          project: { id: 'p-b', name: 'Old', archived: true },
        }),
      ],
    });

    const read = await t.read();

    const live = {
      a: {
        goalId: 'a',
        name: 'Renamed',
        archived: true,
        completed: false,
        project: { id: 'p-a', name: 'Project a', archived: false },
      },
      b: {
        goalId: 'b',
        name: 'Live b',
        archived: false,
        completed: true,
        project: { id: 'p-b', name: 'Old', archived: true },
      },
    };
    expect(read.goals).toEqual([
      { ...live.a, minutes: 30 },
      { ...live.b, minutes: 10 },
    ]);
    expect(read.original!.goals).toEqual([
      { ...live.a, minutes: 30, actual: 75, plannedAttention: 40 },
    ]);
    expect(read.current!.unplannedGoals).toEqual([
      { ...live.b, minutes: 10, actual: 25 },
    ]);
  });

  it('reads one week per call and hands the caller transaction, not a new one, to every collaborator (AC-7)', async () => {
    const t = setup({ minutes: [{ goalId: 'a', minutes: 5 }] });

    await t.read();

    expect(t.weeks.weekOf).not.toHaveBeenCalled();
    expect(t.contributions.byGoalAndDay).toHaveBeenCalledTimes(1);
    expect(t.baselines.of).toHaveBeenCalledTimes(1);
    expect(t.goals.summariesOf).toHaveBeenCalledTimes(1);
    expect(t.txs).toHaveLength(3);
    expect(t.txs.every((seen) => seen === tx)).toBe(true);
  });
});
