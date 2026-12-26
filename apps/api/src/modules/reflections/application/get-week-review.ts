import type {
  TransactionContext,
  UnitOfWork,
} from '../../../common/unit-of-work.js';
import {
  deviationOf,
  type AttentionGoalRead,
  type AttentionPlannedGoalRead,
  type VersionAttentionRead,
  type WeekAttention,
  type WeekAttentionRead,
} from '../../analytics/contracts/index.js';
import type { Caller, GoalReferences } from '../../goals/contracts/index.js';
import type {
  PastWeek,
  WeekCalendar,
  WeekStatus,
} from '../../weeks/contracts/index.js';
import type { CallerWorkspace } from '../../workspaces/contracts/index.js';
import {
  activeGoalIdsOf,
  plannedGoalIdsOf,
  progressChangeOf,
} from '../domain/goal-progress.js';
import { reflectionStatusOf } from '../domain/reflection-status.js';
import { daysOf, goalsWithTimeOf } from '../domain/weekly-attention.js';
import type { PastWeekItem } from './list-past-weeks.js';
import type { ReviewableWeek } from './reviewable-week.js';

export type ReviewVersionRead = Omit<VersionAttentionRead, 'goals'> & {
  goals: (AttentionPlannedGoalRead & { deviation: number | null })[];
};

type ReviewedGoal = Omit<AttentionGoalRead, 'minutes'>;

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

/** One past week of the caller set against its plan (FR-041); writes nothing. */
export class GetWeekReview {
  constructor(
    private readonly unitOfWork: UnitOfWork,
    private readonly callerWorkspace: CallerWorkspace,
    private readonly reviewableWeek: ReviewableWeek,
    private readonly weekStatus: WeekStatus,
    private readonly attention: WeekAttention,
    private readonly goals: GoalReferences,
    private readonly calendar: WeekCalendar,
  ) {}

  execute(query: { userId: string; week: string }): Promise<WeekReviewRead> {
    const { userId, week } = query;
    return this.unitOfWork.run(async (tx) => {
      const { workspaceId } = await this.callerWorkspace.of(userId, tx);
      const { bounds, ...reviewed } = await this.reviewableWeek.of(
        { workspaceId, week },
        tx,
      );
      // Before the minutes: an answer of `finalized` then always has the final ones.
      const finalized = await this.weekStatus.finalizedAtOf(
        { workspaceId, weekStarts: [week] },
        tx,
      );
      const finalizedAt = finalized.get(week) ?? null;
      const caller = { userId, workspaceId };
      const attention = await this.attention.of({ caller, week: reviewed }, tx);
      const { trackedMinutes, goals, original, current } = attention;
      // After the status, for the same reason as the minutes.
      const progress = await this.progressOf(attention, bounds, caller, tx);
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
          this.calendar.weekDaysOf(week),
        ),
      };
    });
  }

  /** Start, End and Change of the planned Goals, or without a plan of the active ones (BR-030). */
  private async progressOf(
    attention: Pick<WeekAttentionRead, 'goals' | 'original' | 'current'>,
    bounds: PastWeek['bounds'],
    caller: Caller,
    tx: TransactionContext,
  ): Promise<WeekReviewGoalProgressRead[]> {
    const { goals, original, current } = attention;
    const range = { from: bounds.start, before: bounds.end };
    const reviewed =
      original && current
        ? plannedGoals(current.goals, original.goals)
        : await this.activeGoals(goals, range, caller, tx);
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

  /** The Goals with time or a Progress Event; only the Event-only ones are read for live fields. */
  private async activeGoals(
    timed: ReviewedGoal[],
    range: { from: Date; before: Date },
    caller: Caller,
    tx: TransactionContext,
  ): Promise<ReviewedGoal[]> {
    const ids = activeGoalIdsOf(
      timed.map((goal) => goal.goalId),
      await this.goals.goalIdsWithProgressIn({ caller, ...range }, tx),
    );
    const live = new Map(timed.map((goal) => [goal.goalId, goal]));
    const eventOnly = ids.filter((id) => !live.has(id));
    if (eventOnly.length > 0) {
      const summaries = await this.goals.summariesOf(
        { goalIds: eventOnly, caller },
        tx,
      );
      for (const { id, ...summary } of summaries.values()) {
        live.set(id, { goalId: id, ...summary });
      }
    }
    return ids.map((id) => live.get(id)!);
  }
}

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
