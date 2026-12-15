import type { TransactionContext } from '../../../common/unit-of-work.js';

export type PlanGoal = { goalId: string; plannedAttention: number };
export type StoredPlan = {
  weekStart: string;
  version: number;
  confirmedAt: Date;
  goals: PlanGoal[];
};

export abstract class WeeklyPlanRepository {
  /** The Current version of the week's plan, Goals in plan order; `null` without a plan. */
  abstract findCurrent(
    query: { workspaceId: string; weekStart: string },
    tx: TransactionContext,
  ): Promise<StoredPlan | null>;

  /** `null` when the week already has a plan. */
  abstract createFirst(
    plan: {
      workspaceId: string;
      weekStart: string;
      confirmedAt: Date;
      goals: PlanGoal[];
    },
    tx: TransactionContext,
  ): Promise<StoredPlan | null>;
}
