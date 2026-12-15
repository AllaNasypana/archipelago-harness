import type { TransactionContext } from '../../../common/unit-of-work.js';
import type { Caller, GoalReferences } from '../../goals/contracts/index.js';
import type { WeekCalendar } from '../../weeks/contracts/index.js';
import { planTotalsOf } from '../domain/weekly-plan.js';
import type { StoredPlan } from './weekly-plan-repository.js';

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

/** The stored plan with its live Goal names and states and the week's zone (D-06-13). */
export class WeeklyPlanAssembler {
  constructor(
    private readonly weeks: WeekCalendar,
    private readonly goals: GoalReferences,
  ) {}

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
    const goals = stored.goals.map((goal) => {
      const live = summaries.get(goal.goalId)!;
      return {
        goalId: goal.goalId,
        plannedAttention: goal.plannedAttention,
        name: live.name,
        completed: live.completed,
        archived: live.archived,
        project: live.project,
      };
    });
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
