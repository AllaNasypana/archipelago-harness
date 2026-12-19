import type { TransactionContext } from '../../../common/unit-of-work.js';

export type PlanGoal = { goalId: string; plannedAttention: number };
export type StoredPlan = {
  weekStart: string;
  version: number;
  confirmedAt: Date;
  goals: PlanGoal[];
};

export type StoredPlanVersion = {
  number: number;
  confirmedAt: Date;
  goals: PlanGoal[];
};
export type StoredPlanHistory = {
  weekStart: string;
  version: number;
  versions: StoredPlanVersion[];
};

export abstract class WeeklyPlanRepository {
  /** Every version of the week's plan, newest first, Goals in plan order; `null` without a plan. */
  abstract findVersions(
    query: { workspaceId: string; weekStart: string },
    tx: TransactionContext,
  ): Promise<StoredPlanHistory | null>;

  /** The Current version of the week's plan, Goals in plan order; `null` without a plan. */
  abstract findCurrent(
    query: { workspaceId: string; weekStart: string },
    tx: TransactionContext,
  ): Promise<StoredPlan | null>;

  /** The weeks in the inclusive bounds whose Current version holds any of the Goals, ascending. */
  abstract findCurrentContaining(
    query: {
      workspaceId: string;
      goalIds: string[];
      fromWeekStart: string;
      toWeekStart: string;
    },
    tx: TransactionContext,
  ): Promise<{ weekStart: string; goalIds: string[] }[]>;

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

  /** A plan write: the plan row locked `FOR UPDATE`; `null` without a plan (US-06-07-api). */
  abstract lockForSave(
    query: { workspaceId: string; weekStart: string },
    tx: TransactionContext,
  ): Promise<{
    planId: string;
    version: number;
    current: StoredPlan;
    order: string[];
  } | null>;

  /** Stores version `expectedVersion + 1`; `false` when the plan is no longer at that version. */
  abstract addVersion(
    input: {
      workspaceId: string;
      planId: string;
      expectedVersion: number;
      confirmedAt: Date;
      goals: PlanGoal[];
    },
    tx: TransactionContext,
  ): Promise<boolean>;

  /** Position `i + 1` for `order[i]`; a row that is already equal is not written. */
  abstract reorder(
    input: { workspaceId: string; planId: string; order: string[] },
    tx: TransactionContext,
  ): Promise<void>;
}
