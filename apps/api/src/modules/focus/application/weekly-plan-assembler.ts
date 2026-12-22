import type { TransactionContext } from '../../../common/unit-of-work.js';
import type {
  Caller,
  GoalReferences,
  GoalSummary,
} from '../../goals/contracts/index.js';
import type {
  WeekCalendar,
  WeekPosition,
} from '../../weeks/contracts/index.js';
import { inactiveGoalIdsOf, needsReviewOf } from '../domain/needs-review.js';
import { planTotalsOf } from '../domain/weekly-plan.js';
import type {
  PlanGoal,
  StoredPlan,
  StoredPlanHistory,
} from './weekly-plan-repository.js';

export type PlanGoalRow = {
  goalId: string;
  plannedAttention: number;
  name: string;
  completed: boolean;
  archived: boolean;
  project: { id: string; name: string; archived: boolean };
  causesNeedsReview: boolean;
};

type PlanMarks = ReturnType<typeof planTotalsOf> &
  ReturnType<typeof needsReviewOf>;

export type WeeklyPlanRead = {
  weekStart: string;
  timeZone: string;
  plan:
    | ({
        version: number;
        confirmedAt: Date;
        goals: PlanGoalRow[];
      } & PlanMarks)
    | null;
};

export type PlanVersionRead = {
  number: number;
  confirmedAt: Date;
  original: boolean;
  current: boolean;
  goals: PlanGoalRow[];
} & PlanMarks;

export type WeeklyPlanVersionsRead = {
  weekStart: string;
  timeZone: string;
  version: number;
  versions: PlanVersionRead[];
};

/** The stored plan with its live Goal names and states and the week's zone (D-06-13). */
export class WeeklyPlanAssembler {
  constructor(
    private readonly weeks: WeekCalendar,
    private readonly goals: GoalReferences,
  ) {}

  async assembleVersions(
    input: {
      caller: Caller;
      weekStart: string;
      stored: StoredPlanHistory | null;
    },
    tx: TransactionContext,
  ): Promise<WeeklyPlanVersionsRead> {
    const { caller, weekStart, stored } = input;
    const position = await this.weeks.positionOf(
      caller.workspaceId,
      weekStart,
      tx,
    );
    const { timeZone } = position;
    if (!stored) return { weekStart, timeZone, version: 0, versions: [] };
    const goalIds = [
      ...new Set(
        stored.versions.flatMap((v) => v.goals.map((goal) => goal.goalId)),
      ),
    ];
    const summaries = await this.goals.summariesOf({ goalIds, caller }, tx);
    const currentGoalIds = stored.versions
      .find((version) => version.number === stored.version)!
      .goals.map((goal) => goal.goalId);
    const inactiveGoalIds = await this.inactiveGoalIdsOf(
      { caller, position, goalIds: currentGoalIds, summaries },
      tx,
    );
    return {
      weekStart,
      timeZone,
      version: stored.version,
      versions: stored.versions.map((version) => {
        const current = version.number === stored.version;
        const causes = new Set(current ? inactiveGoalIds : []);
        const goals = version.goals.map((goal) =>
          rowOf(goal, summaries.get(goal.goalId)!, causes.has(goal.goalId)),
        );
        const totals = planTotalsOf(goals.map((goal) => goal.plannedAttention));
        return {
          number: version.number,
          confirmedAt: version.confirmedAt,
          original: version.number === 1,
          current,
          goals,
          ...totals,
          ...needsReviewOf({
            totalPlannedAttention: totals.totalPlannedAttention,
            inactiveGoalIds: [...causes],
          }),
        };
      }),
    };
  }

  async assemble(
    input: { caller: Caller; weekStart: string; stored: StoredPlan | null },
    tx: TransactionContext,
  ): Promise<WeeklyPlanRead> {
    const { caller, weekStart, stored } = input;
    const position = await this.weeks.positionOf(
      caller.workspaceId,
      weekStart,
      tx,
    );
    const { timeZone } = position;
    if (!stored) return { weekStart, timeZone, plan: null };
    const goalIds = stored.goals.map((goal) => goal.goalId);
    const summaries = await this.goals.summariesOf({ goalIds, caller }, tx);
    const inactiveGoalIds = await this.inactiveGoalIdsOf(
      { caller, position, goalIds, summaries },
      tx,
    );
    const causes = new Set(inactiveGoalIds);
    const goals = stored.goals.map((goal) =>
      rowOf(goal, summaries.get(goal.goalId)!, causes.has(goal.goalId)),
    );
    const totals = planTotalsOf(goals.map((goal) => goal.plannedAttention));
    return {
      weekStart,
      timeZone,
      plan: {
        version: stored.version,
        confirmedAt: stored.confirmedAt,
        goals,
        ...totals,
        ...needsReviewOf({
          totalPlannedAttention: totals.totalPlannedAttention,
          inactiveGoalIds,
        }),
      },
    };
  }

  /** The inactive Goals of a Current version; none outside a current or future week (D-06-29). */
  private async inactiveGoalIdsOf(
    input: {
      caller: Caller;
      position: WeekPosition;
      goalIds: string[];
      summaries: ReadonlyMap<string, GoalSummary>;
    },
    tx: TransactionContext,
  ): Promise<string[]> {
    const { caller, position, goalIds, summaries } = input;
    const appliesToWeek = position.kind !== 'past';
    const completedIds = goalIds.filter((id) => summaries.get(id)!.completed);
    let week: { start: Date; end: Date } | null = null;
    let completions: ReadonlyMap<string, Date> = new Map();
    if (appliesToWeek && completedIds.length > 0) {
      const { workspaceId } = caller;
      const first = await this.weeks.dayBounds(
        workspaceId,
        position.weekStart,
        tx,
      );
      const last = await this.weeks.dayBounds(
        workspaceId,
        position.weekEnd,
        tx,
      );
      week = { start: first.start, end: last.end };
      completions = await this.goals.latestCompletionsOf(
        { goalIds: completedIds, caller },
        tx,
      );
    }
    return inactiveGoalIdsOf({
      appliesToWeek,
      week,
      goals: goalIds.map((id) => {
        const summary = summaries.get(id)!;
        return {
          goalId: id,
          archived: summary.archived,
          projectArchived: summary.project.archived,
          completed: summary.completed,
          latestCompletedAt: completions.get(id) ?? null,
        };
      }),
    });
  }
}

function rowOf(
  goal: PlanGoal,
  live: Omit<PlanGoalRow, 'goalId' | 'plannedAttention' | 'causesNeedsReview'>,
  causesNeedsReview: boolean,
): PlanGoalRow {
  return {
    goalId: goal.goalId,
    plannedAttention: goal.plannedAttention,
    name: live.name,
    completed: live.completed,
    archived: live.archived,
    project: live.project,
    causesNeedsReview,
  };
}
