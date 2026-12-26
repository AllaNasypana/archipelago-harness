import type { TransactionContext } from '../../../common/unit-of-work.js';
import type {
  ContributionMinutes,
  GoalDayMinutes,
} from '../../contributions/contracts/index.js';
import type { PlanBaselines } from '../../focus/contracts/index.js';
import type {
  Caller,
  GoalReferences,
  GoalSummary,
} from '../../goals/contracts/index.js';
import type { WeekCalendar, WeekRef } from '../../weeks/contracts/index.js';
import { minutesPerGoalOf, weekAttentionOf } from '../domain/week-attention.js';

type Project = { id: string; name: string; archived: boolean };
export type AttentionGoalRead = {
  goalId: string;
  name: string;
  completed: boolean;
  archived: boolean;
  project: Project;
  minutes: number;
};
export type AttentionShareGoalRead = AttentionGoalRead & {
  actual: number | null;
};
export type AttentionPlannedGoalRead = AttentionShareGoalRead & {
  plannedAttention: number;
};
export type VersionAttentionRead = {
  version: number;
  focusMinutes: number;
  unplannedMinutes: number;
  focus: number | null;
  unplanned: number | null;
  goals: AttentionPlannedGoalRead[];
  unplannedGoals: AttentionShareGoalRead[];
};
export type WeekAttentionRead = {
  weekStart: string;
  timeZone: string;
  trackedMinutes: number;
  goals: AttentionGoalRead[];
  original: VersionAttentionRead | null;
  current: VersionAttentionRead | null;
  /** The minutes read behind every figure: no order, no row for a day without time. */
  dayMinutes: GoalDayMinutes[];
};

/** The attention of one week of the caller's Workspace (FR-033, BR-024); one week per call. */
export class WeekAttention {
  constructor(
    private readonly calendar: WeekCalendar,
    private readonly minutes: ContributionMinutes,
    private readonly baselines: PlanBaselines,
    private readonly goals: GoalReferences,
  ) {}

  async of(
    input: { caller: Caller; week: WeekRef },
    tx: TransactionContext,
  ): Promise<WeekAttentionRead> {
    const { caller } = input;
    const { workspaceId } = caller;
    const { weekStart, timeZone } = input.week;
    const dayMinutes = await this.minutes.byGoalAndDay(
      {
        workspaceId,
        from: weekStart,
        before: this.calendar.weekAfter(weekStart, 1),
      },
      tx,
    );
    const contributed = minutesPerGoalOf(dayMinutes);
    const baselines = await this.baselines.of({ workspaceId, weekStart }, tx);
    const figures = weekAttentionOf(contributed, baselines);
    const goalIds = new Set([
      ...contributed.map((row) => row.goalId),
      ...(baselines?.original.goals ?? []).map((goal) => goal.goalId),
      ...(baselines?.current.goals ?? []).map((goal) => goal.goalId),
    ]);
    const summaries =
      goalIds.size === 0
        ? new Map<string, GoalSummary>()
        : await this.goals.summariesOf({ goalIds: [...goalIds], caller }, tx);
    const live = (goalId: string) => liveOf(summaries.get(goalId)!);
    const withLive = <T extends { goalId: string }>(row: T) => ({
      ...row,
      ...live(row.goalId),
    });
    const versionOf = (
      version: typeof figures.original,
    ): VersionAttentionRead | null =>
      version && {
        ...version,
        goals: version.goals.map(withLive),
        unplannedGoals: version.unplannedGoals.map(withLive),
      };
    return {
      weekStart,
      timeZone,
      trackedMinutes: figures.trackedMinutes,
      goals: figures.goals.map(withLive),
      original: versionOf(figures.original),
      current: versionOf(figures.current),
      dayMinutes,
    };
  }
}

const liveOf = (summary: GoalSummary) => ({
  name: summary.name,
  completed: summary.completed,
  archived: summary.archived,
  project: {
    id: summary.project.id,
    name: summary.project.name,
    archived: summary.project.archived,
  },
});
