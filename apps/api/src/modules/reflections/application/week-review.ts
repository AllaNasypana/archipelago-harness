import type { TransactionContext } from '../../../common/unit-of-work.js';
import {
  deviationOf,
  type AttentionGoalRead,
  type AttentionPlannedGoalRead,
  type VersionAttentionRead,
  type WeekAttention,
  type WeekAttentionRead,
} from '../../analytics/contracts/index.js';
import type { Caller, GoalReferences } from '../../goals/contracts/index.js';
import type { PastWeek, WeekCalendar } from '../../weeks/contracts/index.js';
import {
  activeGoalIdsOf,
  plannedGoalIdsOf,
  progressChangeOf,
} from '../domain/goal-progress.js';
import { reflectionStatusOf } from '../domain/reflection-status.js';
import { daysOf, goalsWithTimeOf } from '../domain/weekly-attention.js';
import type { KeptGoalsRepository } from './kept-goals-repository.js';
import type { PastWeekItem } from './list-past-weeks.js';

export type ReviewVersionRead = Omit<VersionAttentionRead, 'goals'> & {
  goals: (AttentionPlannedGoalRead & { deviation: number | null })[];
};

export type ReviewedGoal = Omit<AttentionGoalRead, 'minutes'>;

export type WeekReviewGoalProgressRead = ReviewedGoal & {
  start: number;
  end: number;
  change: number;
};

export type WeekReviewGoalDaysRead = ReviewedGoal & {
  days: { date: string; minutes: number }[];
};

export type WeekReviewRead = PastWeekItem & {
  weeklyAttention: WeekReviewGoalDaysRead[];
  progress: WeekReviewGoalProgressRead[];
  attention: Pick<WeekAttentionRead, 'trackedMinutes' | 'goals'> & {
    original: ReviewVersionRead | null;
    current: ReviewVersionRead | null;
  };
};

/** The kept values of a Goal of a finalized week; never a live fallback (D-08-18). */
type KeptGoalOf = (goalId: string) => ReviewedGoal;

/**
 * Everything the review of one past week shows: what `GetWeekReview` returns and what a
 * confirmation is compared with. A finalized week shows the names and states kept then (D-08-02).
 */
export class WeekReview {
  constructor(
    private readonly attention: WeekAttention,
    private readonly goals: GoalReferences,
    private readonly calendar: WeekCalendar,
    private readonly keptGoals: KeptGoalsRepository,
  ) {}

  async of(
    input: { caller: Caller; week: PastWeek; finalizedAt: Date | null },
    tx: TransactionContext,
  ): Promise<WeekReviewRead> {
    const { caller, finalizedAt } = input;
    const { bounds, ...reviewed } = input.week;
    const live = await this.attention.of({ caller, week: reviewed }, tx);
    const kept =
      finalizedAt === null
        ? null
        : keptGoalOf(
            await this.keptGoals.find(
              {
                workspaceId: caller.workspaceId,
                weekStart: reviewed.weekStart,
              },
              tx,
            ),
          );
    const attention = kept ? withKept(live, kept) : live;
    const { trackedMinutes, goals, original, current } = attention;
    const progress = await this.progressOf(attention, bounds, caller, kept, tx);
    return {
      ...reviewed,
      status: reflectionStatusOf(finalizedAt),
      finalizedAt,
      attention: {
        trackedMinutes,
        goals,
        original: original && withDeviations(original),
        current: current && withDeviations(current),
      },
      progress,
      weeklyAttention: weeklyAttentionOf(
        attention,
        this.calendar.weekDaysOf(reviewed.weekStart),
      ),
    };
  }

  /** Start, End and Change of the planned Goals, or without a plan of the active ones (BR-030). */
  private async progressOf(
    attention: Pick<WeekAttentionRead, 'goals' | 'original' | 'current'>,
    bounds: PastWeek['bounds'],
    caller: Caller,
    kept: KeptGoalOf | null,
    tx: TransactionContext,
  ): Promise<WeekReviewGoalProgressRead[]> {
    const { goals, original, current } = attention;
    const range = { from: bounds.start, before: bounds.end };
    const reviewed =
      original && current
        ? plannedGoals(current.goals, original.goals)
        : await this.activeGoals(goals, range, caller, kept, tx);
    if (reviewed.length === 0) return [];
    const valuesByGoal = await this.goals.startAndEndProgressOf(
      { caller, goalIds: reviewed.map((goal) => goal.goalId), ...range },
      tx,
    );
    return reviewed.map((goal) => {
      const { start, end } = valuesByGoal.get(goal.goalId)!;
      return { ...goal, start, end, change: progressChangeOf({ start, end }) };
    });
  }

  /** The Goals with time or a Progress Event; only the Event-only ones need their fields read. */
  private async activeGoals(
    timed: ReviewedGoal[],
    range: { from: Date; before: Date },
    caller: Caller,
    kept: KeptGoalOf | null,
    tx: TransactionContext,
  ): Promise<ReviewedGoal[]> {
    const ids = activeGoalIdsOf(
      timed.map((goal) => goal.goalId),
      await this.goals.goalIdsWithProgressIn({ caller, ...range }, tx),
    );
    const known = new Map(timed.map((goal) => [goal.goalId, goal]));
    const eventOnly = ids.filter((id) => !known.has(id));
    const others = kept
      ? eventOnly.map(kept)
      : await this.liveGoals(eventOnly, caller, tx);
    for (const goal of others) known.set(goal.goalId, goal);
    return ids.map((id) => known.get(id)!);
  }

  private async liveGoals(
    goalIds: string[],
    caller: Caller,
    tx: TransactionContext,
  ): Promise<ReviewedGoal[]> {
    if (goalIds.length === 0) return [];
    const summaries = await this.goals.summariesOf({ goalIds, caller }, tx);
    return [...summaries.values()].map(({ id, ...summary }) => ({
      goalId: id,
      ...summary,
    }));
  }
}

const keptGoalOf = (rows: ReviewedGoal[]): KeptGoalOf => {
  const byId = new Map(rows.map((goal) => [goal.goalId, goal]));
  return (goalId) => {
    const goal = byId.get(goalId);
    if (!goal) throw new Error(`No kept values of Goal ${goalId}`);
    return goal;
  };
};

/** The same figures and order, with the kept name and state of every Goal. */
const withKept = (
  attention: WeekAttentionRead,
  kept: KeptGoalOf,
): WeekAttentionRead => {
  const replaced = <T extends ReviewedGoal>(goals: T[]): T[] =>
    goals.map((goal) => ({ ...goal, ...kept(goal.goalId) }));
  const versionOf = (
    version: VersionAttentionRead | null,
  ): VersionAttentionRead | null =>
    version && {
      ...version,
      goals: replaced(version.goals),
      unplannedGoals: replaced(version.unplannedGoals),
    };
  return {
    ...attention,
    goals: replaced(attention.goals),
    original: versionOf(attention.original),
    current: versionOf(attention.current),
  };
};

const weeklyAttentionOf = (
  attention: WeekAttentionRead,
  dates: string[],
): WeekReviewGoalDaysRead[] =>
  goalsWithTimeOf<AttentionGoalRead>(attention).map((goal) => ({
    ...goal,
    days: daysOf(goal.goalId, dates, attention.dayMinutes),
  }));

const plannedGoals = (
  current: ReviewedGoal[],
  original: ReviewedGoal[],
): ReviewedGoal[] => {
  const live = new Map(
    [...current, ...original].map((goal) => [goal.goalId, goal]),
  );
  const ids = plannedGoalIdsOf(
    current.map((goal) => goal.goalId),
    original.map((goal) => goal.goalId),
  );
  return ids.map((id) => live.get(id)!);
};

const withDeviations = (version: VersionAttentionRead): ReviewVersionRead => ({
  ...version,
  goals: version.goals.map((goal) => ({
    ...goal,
    deviation: deviationOf(goal.actual, goal.plannedAttention),
  })),
});
