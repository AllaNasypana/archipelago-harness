import type { TransactionContext } from '../../../common/unit-of-work.js';

export type PlanGoal = { goalId: string; plannedAttention: number };
export type StoredPlan = {
  weekStart: string;
  version: number;
  confirmedAt: Date;
  goals: PlanGoal[];
};

export abstract class WeeklyPlanRepository {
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
