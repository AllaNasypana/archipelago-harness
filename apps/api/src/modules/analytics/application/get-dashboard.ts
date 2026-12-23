import type {
  TransactionContext,
  UnitOfWork,
} from '../../../common/unit-of-work.js';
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
import type {
  AttentionPlannedGoalRead,
  VersionAttentionRead,
  WeekAttention,
} from './week-attention.js';

export type DashboardFocusGoalRead = AttentionPlannedGoalRead & {
  deviation: number | null;
};
export type DashboardVersionRead = Omit<VersionAttentionRead, 'goals'> & {
  goals: DashboardFocusGoalRead[];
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
      const attention = await this.attention.of(
        { caller: { userId, workspaceId }, week },
        tx,
      );
      return {
        period,
        weekStart: week.weekStart,
        weekEnd: week.weekEnd,
        finalization,
        trackedMinutes: attention.trackedMinutes,
        original: attention.original && withDeviations(attention.original),
        current: attention.current && withDeviations(attention.current),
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
}

const withDeviations = (
  version: VersionAttentionRead,
): DashboardVersionRead => ({
  ...version,
  goals: version.goals.map((goal) => ({
    ...goal,
    deviation: deviationOf(goal.actual, goal.plannedAttention),
  })),
});
