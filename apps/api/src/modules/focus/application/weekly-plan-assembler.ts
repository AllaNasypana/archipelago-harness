import type { TransactionContext } from '../../../common/unit-of-work.js';
import type { Caller, GoalReferences } from '../../goals/contracts/index.js';
import type { WeekCalendar } from '../../weeks/contracts/index.js';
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
};

export type WeeklyPlanRead = {
  weekStart: string;
  timeZone: string;
  plan:
    | ({
        version: number;
        confirmedAt: Date;
        goals: PlanGoalRow[];
      } & ReturnType<typeof planTotalsOf>)
    | null;
};

export type PlanVersionRead = {
  number: number;
  confirmedAt: Date;
  original: boolean;
  current: boolean;
  goals: PlanGoalRow[];
} & ReturnType<typeof planTotalsOf>;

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
    const { timeZone } = await this.weeks.weekOf(
      caller.workspaceId,
      weekStart,
      tx,
    );
    if (!stored) return { weekStart, timeZone, version: 0, versions: [] };
    const goalIds = [
      ...new Set(
        stored.versions.flatMap((v) => v.goals.map((goal) => goal.goalId)),
      ),
    ];
    const summaries = await this.goals.summariesOf({ goalIds, caller }, tx);
    return {
      weekStart,
      timeZone,
      version: stored.version,
      versions: stored.versions.map((version) => {
        const goals = version.goals.map((goal) =>
          rowOf(goal, summaries.get(goal.goalId)!),
        );
        return {
          number: version.number,
          confirmedAt: version.confirmedAt,
          original: version.number === 1,
          current: version.number === stored.version,
          goals,
          ...planTotalsOf(goals.map((goal) => goal.plannedAttention)),
        };
      }),
    };
  }

  async assemble(
    input: { caller: Caller; weekStart: string; stored: StoredPlan | null },
    tx: TransactionContext,
  ): Promise<WeeklyPlanRead> {
    const { caller, weekStart, stored } = input;
    const { timeZone } = await this.weeks.weekOf(
      caller.workspaceId,
      weekStart,
      tx,
    );
    if (!stored) return { weekStart, timeZone, plan: null };
    const summaries = await this.goals.summariesOf(
      { goalIds: stored.goals.map((goal) => goal.goalId), caller },
      tx,
    );
    const goals = stored.goals.map((goal) =>
      rowOf(goal, summaries.get(goal.goalId)!),
    );
    return {
      weekStart,
      timeZone,
      plan: {
        version: stored.version,
        confirmedAt: stored.confirmedAt,
        goals,
        ...planTotalsOf(goals.map((goal) => goal.plannedAttention)),
      },
    };
  }
}

function rowOf(
  goal: PlanGoal,
  live: Omit<PlanGoalRow, 'goalId' | 'plannedAttention'>,
): PlanGoalRow {
  return {
    goalId: goal.goalId,
    plannedAttention: goal.plannedAttention,
    name: live.name,
    completed: live.completed,
    archived: live.archived,
    project: live.project,
  };
}
