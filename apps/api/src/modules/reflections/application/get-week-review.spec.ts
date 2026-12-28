import { vi } from 'vitest';
import {
  CountingWeekRepository,
  weekReadSetup,
} from '../../../../test/support/week-use-case-fakes.js';
import type { TransactionContext } from '../../../common/unit-of-work.js';
import { WeekAttention } from '../../analytics/contracts/index.js';
import type { ContributionMinutes } from '../../contributions/contracts/index.js';
import type {
  PlanBaseline,
  PlanBaselines,
} from '../../focus/contracts/index.js';
import type { GoalReferences } from '../../goals/contracts/index.js';
import { WeekStatus } from '../../weeks/contracts/index.js';
import { WeekNotReviewableError } from '../domain/errors.js';
import { GetWeekReview } from './get-week-review.js';
import { ReviewableWeek } from './reviewable-week.js';
import { WeekReview } from './week-review.js';

// The clock is Wednesday 2026-03-18, so 2026-03-09 is the latest past week.
const PAST = '2026-03-09';
const CURRENT = '2026-03-16';

/** Answers the finalized read only once `gate` has resolved. */
class GatedWeekRepository extends CountingWeekRepository {
  gate: Promise<void> = Promise.resolve();
  /** Set: the week asked for is finalized at this instant. */
  finalizedAt: Date | null = null;

  override async finalizedAmong(workspaceId: string, weekStarts: string[]) {
    const rows = await super.finalizedAmong(workspaceId, weekStarts);
    await this.gate;
    const { finalizedAt } = this;
    return finalizedAt
      ? weekStarts.map((weekStart) => ({ weekStart, finalizedAt }))
      : rows;
  }
}

const version = (number: number, goalIds: string[]): PlanBaseline => ({
  number,
  goals: goalIds.map((goalId) => ({ goalId, plannedAttention: 10 })),
});

interface SetupOptions {
  /** `false`: the week has no confirmed plan. */
  plan?: boolean;
  /** The Goals with time, most minutes last. */
  timed?: string[];
  /** The Goals with a Progress Event in the week. */
  withEvent?: string[];
  /** The rows of the minutes read, instead of one per Goal of `timed`. */
  rows?: { goalId: string; date: string; minutes: number }[];
}

function setup(options: SetupOptions = {}) {
  const { plan = true, timed = ['a', 'd'], withEvent = [] } = options;
  const base = weekReadSetup({
    history: [{ timeZone: 'UTC', effectiveFromWeek: '2000-01-03' }],
  });
  const [unitOfWork, callerWorkspace, calendar] = base.collaborators;
  const weeks = new GatedWeekRepository();
  const minutes = {
    byGoalAndDay: vi.fn(() =>
      Promise.resolve(
        options.rows ??
          timed.map((goalId, index) => ({
            goalId,
            date: PAST,
            minutes: 10 * (index + 1),
          })),
      ),
    ),
  };
  const baselines = {
    of: vi.fn(() =>
      Promise.resolve(
        plan
          ? {
              original: version(1, ['a', 'b']),
              current: version(2, ['a', 'c']),
            }
          : null,
      ),
    ),
  };
  const goals = {
    goalIdsWithProgressIn: vi.fn(() => Promise.resolve(withEvent)),
    startAndEndProgressOf: vi.fn((ref: { goalIds: string[] }) =>
      Promise.resolve(
        new Map(ref.goalIds.map((id) => [id, { start: 0, end: 0 }])),
      ),
    ),
    summariesOf: vi.fn((ref: { goalIds: string[] }, _tx: TransactionContext) =>
      Promise.resolve(
        new Map(
          ref.goalIds.map((id) => [
            id,
            {
              id,
              name: id,
              archived: false,
              completed: false,
              project: { id: 'p', name: 'Health', archived: false },
            },
          ]),
        ),
      ),
    ),
  };
  const keptGoals = {
    insertAll: vi.fn(() => Promise.resolve()),
    find: vi.fn(() =>
      Promise.resolve(
        ['a', 'b', 'c', 'd', 'y', 'z'].map((goalId) => ({
          goalId,
          name: `Kept ${goalId}`,
          archived: false,
          completed: false,
          project: { id: 'p', name: 'Health', archived: false },
        })),
      ),
    ),
  };
  const getWeekReview = new GetWeekReview(
    unitOfWork,
    callerWorkspace,
    new ReviewableWeek(calendar),
    new WeekStatus(weeks),
    new WeekReview(
      new WeekAttention(
        calendar,
        minutes as unknown as ContributionMinutes,
        baselines as unknown as PlanBaselines,
        goals as unknown as GoalReferences,
      ),
      goals as unknown as GoalReferences,
      calendar,
      keptGoals,
    ),
  );
  return {
    ...base,
    keptGoals,
    weeks,
    minutes,
    baselines,
    goals,
    read: (week: string) =>
      getWeekReview.execute({ userId: base.userId, week }),
  };
}

describe('GetWeekReview.execute (US-08-02-api)', () => {
  it('reads neither week rows nor minutes for a week it refuses (AC-4)', async () => {
    const t = setup();

    await expect(t.read(CURRENT)).rejects.toBeInstanceOf(
      WeekNotReviewableError,
    );

    expect(t.weeks.reads).toEqual([]);
    expect(t.minutes.byGoalAndDay).not.toHaveBeenCalled();
    await t.read(PAST);
    expect(t.minutes.byGoalAndDay).toHaveBeenCalledTimes(1);
  });

  it('reads the Workspace, history, clock, week row, minutes, plan, Goal summaries, start and end progress and Event IDs once each with a plan (Persistence)', async () => {
    const t = setup({ withEvent: ['d', 'b'] });
    const now = vi.spyOn(t.clock, 'now');

    const read = await t.read(PAST);

    expect(read.attention.original?.goals).toHaveLength(2);
    expect(read.attention.current?.goals).toHaveLength(2);
    expect(t.lookups).toHaveLength(1);
    expect(t.history.listed).toHaveLength(1);
    expect(now).toHaveBeenCalledTimes(1);
    expect(t.weeks.reads).toHaveLength(1);
    expect(t.minutes.byGoalAndDay).toHaveBeenCalledTimes(1);
    expect(t.baselines.of).toHaveBeenCalledTimes(1);
    expect(t.goals.summariesOf).toHaveBeenCalledTimes(1);
    expect(t.goals.startAndEndProgressOf).toHaveBeenCalledTimes(1);
    expect(t.goals.goalIdsWithProgressIn).toHaveBeenCalledTimes(1);
  });

  it('reads a second summaries, for the outside Event-only Goal alone, with a plan (US-08-14-api Persistence)', async () => {
    const t = setup({ withEvent: ['b', 'z', 'd'] });

    await t.read(PAST);

    expect(t.goals.summariesOf).toHaveBeenCalledTimes(2);
    const [second] = t.goals.summariesOf.mock.calls[1]!;
    expect(second.goalIds).toEqual(['z']);
  });

  it('takes the outside Event-only Goal of a finalized week with a plan from the kept values (US-08-14-api AC-4)', async () => {
    const t = setup({ withEvent: ['z'] });
    t.weeks.finalizedAt = new Date('2026-03-16T08:00:00Z');

    const read = await t.read(PAST);

    expect(t.goals.summariesOf).toHaveBeenCalledTimes(1);
    expect(read.progress).toContainEqual(
      expect.objectContaining({ goalId: 'z', name: 'Kept z' }),
    );
  });

  it('reads the summaries of the Event-only Goals alone, once, without a plan (Persistence)', async () => {
    const t = setup({ plan: false, withEvent: ['z', 'a', 'y'] });

    await t.read(PAST);

    expect(t.history.listed).toHaveLength(1);
    expect(t.goals.goalIdsWithProgressIn).toHaveBeenCalledTimes(1);
    expect(t.goals.startAndEndProgressOf).toHaveBeenCalledTimes(1);
    const [asked] = t.goals.startAndEndProgressOf.mock.calls[0]!;
    expect([...asked.goalIds].sort()).toEqual(['a', 'd', 'y', 'z']);
    expect(t.goals.summariesOf).toHaveBeenCalledTimes(2);
    const [second] = t.goals.summariesOf.mock.calls[1]!;
    expect([...second.goalIds].sort()).toEqual(['y', 'z']);
  });

  it('reads the kept values once and no Event-only summaries for a finalized week without a plan (US-08-10-api AC-1, AC-2)', async () => {
    const t = setup({ plan: false, withEvent: ['z', 'a', 'y'] });
    t.weeks.finalizedAt = new Date('2026-03-16T08:00:00Z');

    const read = await t.read(PAST);

    expect(t.keptGoals.find).toHaveBeenCalledTimes(1);
    // The one call of the attention read, for the Goals with time.
    expect(t.goals.summariesOf).toHaveBeenCalledTimes(1);
    expect(read.progress.map((goal) => goal.name).sort()).toEqual([
      'Kept a',
      'Kept d',
      'Kept y',
      'Kept z',
    ]);
  });

  it('reads no second summaries without a plan when every Goal with an Event has time (Persistence)', async () => {
    const t = setup({ plan: false, withEvent: ['a'] });

    await t.read(PAST);

    expect(t.goals.goalIdsWithProgressIn).toHaveBeenCalledTimes(1);
    expect(t.goals.startAndEndProgressOf).toHaveBeenCalledTimes(1);
    expect(t.goals.summariesOf).toHaveBeenCalledTimes(1);
  });

  it('reads only the Event IDs without a plan, time or Event (Persistence)', async () => {
    const t = setup({ plan: false, timed: [] });

    await t.read(PAST);

    expect(t.goals.goalIdsWithProgressIn).toHaveBeenCalledTimes(1);
    expect(t.goals.startAndEndProgressOf).not.toHaveBeenCalled();
    expect(t.goals.summariesOf).not.toHaveBeenCalled();
  });

  it('reads no progress until the finalized state has resolved (AC-1)', async () => {
    const t = setup({ plan: false, withEvent: ['z'] });
    let release = (): void => undefined;
    t.weeks.gate = new Promise<void>((resolve) => {
      release = resolve;
    });

    const pending = t.read(PAST);
    // A rejection before the gate opens must fail the test, not go unhandled.
    pending.catch(() => undefined);
    await new Promise((resolve) => setImmediate(resolve));

    expect(t.weeks.reads).toHaveLength(1);
    expect(t.goals.goalIdsWithProgressIn).not.toHaveBeenCalled();
    expect(t.goals.startAndEndProgressOf).not.toHaveBeenCalled();

    release();
    await pending;
    expect(t.goals.goalIdsWithProgressIn).toHaveBeenCalledTimes(1);
    expect(t.goals.startAndEndProgressOf).toHaveBeenCalledTimes(1);
  });

  it('reads no progress for a week it refuses (AC-4)', async () => {
    const t = setup({ plan: false, withEvent: ['z'] });
    await t.read(PAST);
    expect(t.goals.goalIdsWithProgressIn).toHaveBeenCalledTimes(1);
    expect(t.goals.startAndEndProgressOf).toHaveBeenCalledTimes(1);

    await expect(t.read(CURRENT)).rejects.toBeInstanceOf(
      WeekNotReviewableError,
    );

    expect(t.goals.goalIdsWithProgressIn).toHaveBeenCalledTimes(1);
    expect(t.goals.startAndEndProgressOf).toHaveBeenCalledTimes(1);
  });

  it('does not read the minutes until the finalized state has resolved (AC-1)', async () => {
    const t = setup();
    let release = (): void => undefined;
    t.weeks.gate = new Promise<void>((resolve) => {
      release = resolve;
    });

    const pending = t.read(PAST);
    // A rejection before the gate opens must fail the test, not go unhandled.
    pending.catch(() => undefined);
    await new Promise((resolve) => setImmediate(resolve));

    expect(t.weeks.reads).toHaveLength(1);
    expect(t.minutes.byGoalAndDay).not.toHaveBeenCalled();

    release();
    await pending;
    expect(t.minutes.byGoalAndDay).toHaveBeenCalledTimes(1);
  });

  it('gives the Tracked Time, the Goal totals and the days of weeklyAttention from the rows of one minutes read (US-08-04-api AC-2)', async () => {
    const t = setup({
      rows: [
        { goalId: 'a', date: '2026-03-09', minutes: 10 },
        { goalId: 'd', date: '2026-03-15', minutes: 20 },
        { goalId: 'a', date: '2026-03-11', minutes: 5 },
      ],
    });
    const week = (...minutes: number[]) =>
      [
        '2026-03-09',
        '2026-03-10',
        '2026-03-11',
        '2026-03-12',
        '2026-03-13',
        '2026-03-14',
        '2026-03-15',
      ].map((date, index) => ({ date, minutes: minutes[index] }));

    const read = await t.read(PAST);

    expect(t.minutes.byGoalAndDay).toHaveBeenCalledTimes(1);
    expect(read).toMatchObject({
      attention: {
        trackedMinutes: 35,
        goals: [
          { goalId: 'd', minutes: 20 },
          { goalId: 'a', minutes: 15 },
        ],
      },
      weeklyAttention: [
        { goalId: 'a', days: week(10, 0, 5, 0, 0, 0, 0) },
        { goalId: 'd', days: week(0, 0, 0, 0, 0, 0, 20) },
      ],
    });
  });
});
