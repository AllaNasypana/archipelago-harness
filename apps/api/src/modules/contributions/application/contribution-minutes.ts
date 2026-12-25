import type { TransactionContext } from '../../../common/unit-of-work.js';
import type { ContributionRepository } from './contribution-repository.js';

export type GoalMinutes = { goalId: string; minutes: number };

/** Exact minutes per Goal of one Workspace, over a date range or all dates, in any Goal state. */
export class ContributionMinutes {
  constructor(private readonly contributions: ContributionRepository) {}

  byGoal(
    query: { workspaceId: string; from: string; before: string },
    tx: TransactionContext,
  ): Promise<GoalMinutes[]> {
    return this.contributions.minutesByGoal(query, tx);
  }

  allTimeByGoal(
    query: { workspaceId: string; goalIds: string[] },
    tx: TransactionContext,
  ): Promise<GoalMinutes[]> {
    return this.contributions.allTimeMinutesByGoal(query, tx);
  }
}
