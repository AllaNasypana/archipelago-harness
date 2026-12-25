import type {
  TransactionContext,
  UnitOfWork,
} from '../../../common/unit-of-work.js';
import type { Priority } from '../../../common/priority.js';
import type { ContributionMinutes } from '../../contributions/contracts/index.js';
import type {
  Caller,
  GoalPriorityAndProgress,
  GoalReferences,
} from '../../goals/contracts/index.js';
import type {
  RelativeWeek,
  WeekCalendar,
  WeekStatus,
} from '../../weeks/contracts/index.js';
import type { CallerWorkspace } from '../../workspaces/contracts/index.js';
import {
  deviationOf,
  type DashboardPeriod,
  type WeekFinalization,
} from '../domain/dashboard.js';
import { insightsOf, type DashboardInsight } from '../domain/insights.js';
import type {
  AttentionPlannedGoalRead,
  VersionAttentionRead,
  WeekAttention,
} from './week-attention.js';

export type DashboardFocusGoalRead = AttentionPlannedGoalRead & {
  deviation: number | null;
  priority: Priority;
  progress: number;
  allTimeMinutes: number;
};
export type DashboardVersionRead = Omit<VersionAttentionRead, 'goals'> & {
  goals: DashboardFocusGoalRead[];
  insights: DashboardInsight[];
};
export type DashboardRead = {
  period: DashboardPeriod;
  weekStart: string;
  weekEnd: string;
  finalization: WeekFinalization | null;
  trackedMinutes: number;
  original: DashboardVersionRead | null;
  current: DashboardVersionRead | null;
};

/** The Dashboard week as one read; writes nothing. */
export class GetDashboard {
  constructor(
    private readonly unitOfWork: UnitOfWork,
    private readonly callerWorkspace: CallerWorkspace,
    private readonly calendar: WeekCalendar,
    private readonly status: WeekStatus,
    private readonly attention: WeekAttention,
    private readonly goals: GoalReferences,
    private readonly minutes: ContributionMinutes,
  ) {}

  execute(command: {
    userId: string;
    period: DashboardPeriod;
  }): Promise<DashboardRead> {
    const { userId, period } = command;
    return this.unitOfWork.run(async (tx) => {
      const { workspaceId } = await this.callerWorkspace.of(userId, tx);
      const week = await this.calendar.relativeWeek(
        workspaceId,
        period === 'current' ? 0 : -1,
        tx,
      );
      // Before the minutes: an answer of `finalized` then always has the final ones.
      const finalization = await this.finalizationOf(
        { workspaceId, period, week },
        tx,
      );
      const caller = { userId, workspaceId };
      const attention = await this.attention.of({ caller, week }, tx);
      const { original, current } = attention;
      const toDashboard = await this.focusGoalsOf(
        {
          caller,
          trackedMinutes: attention.trackedMinutes,
          versions: [original, current],
        },
        tx,
      );
      return {
        period,
        weekStart: week.weekStart,
        weekEnd: week.weekEnd,
        finalization,
        trackedMinutes: attention.trackedMinutes,
        original: original && toDashboard(original),
        current: current && toDashboard(current),
      };
    });
  }

  private async finalizationOf(
    input: {
      workspaceId: string;
      period: DashboardPeriod;
      week: RelativeWeek;
    },
    tx: TransactionContext,
  ): Promise<WeekFinalization | null> {
    const { workspaceId, period, week } = input;
    if (period === 'current') return null;
    if (week.weekStart < week.firstWeekStart) return 'outside_reflection';
    const finalized = await this.status.finalizedOf(
      { workspaceId, dates: [week.weekStart] },
      tx,
    );
    return finalized.has(week.weekStart) ? 'finalized' : 'not_finalized';
  }

  /**
   * One read each of priority, progress and all-time minutes for the Focus Goals of both
   * versions, none without a plan; answers the mapper that adds them, each deviation and the
   * insights of a version.
   */
  private async focusGoalsOf(
    input: {
      caller: Caller;
      trackedMinutes: number;
      versions: (VersionAttentionRead | null)[];
    },
    tx: TransactionContext,
  ): Promise<(version: VersionAttentionRead) => DashboardVersionRead> {
    const { caller, trackedMinutes, versions } = input;
    const goalIds = [
      ...new Set(
        versions.flatMap((version) =>
          (version?.goals ?? []).map((goal) => goal.goalId),
        ),
      ),
    ];
    const [own, allTime] =
      goalIds.length === 0
        ? [new Map<string, GoalPriorityAndProgress>(), []]
        : [
            await this.goals.priorityAndProgressOf({ goalIds, caller }, tx),
            await this.minutes.allTimeByGoal(
              { workspaceId: caller.workspaceId, goalIds },
              tx,
            ),
          ];
    const minutesOf = new Map(allTime.map((row) => [row.goalId, row.minutes]));
    return (version) => ({
      ...version,
      goals: version.goals.map((goal) => ({
        ...goal,
        ...own.get(goal.goalId)!,
        deviation: deviationOf(goal.actual, goal.plannedAttention),
        allTimeMinutes: minutesOf.get(goal.goalId) ?? 0,
      })),
      insights: insightsOf(trackedMinutes, version),
    });
  }
}
