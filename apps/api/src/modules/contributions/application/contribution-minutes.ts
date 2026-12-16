import type { TransactionContext } from '../../../common/unit-of-work.js';
import type { ContributionRepository } from './contribution-repository.js';

export type GoalMinutes = { goalId: string; minutes: number };

/** Exact minutes per Goal over a date range of one Workspace, whatever the Goal's state. */
export class ContributionMinutes {
  constructor(private readonly contributions: ContributionRepository) {}

  byGoal(
    query: { workspaceId: string; from: string; before: string },
    tx: TransactionContext,
  ): Promise<GoalMinutes[]> {
    return this.contributions.minutesByGoal(query, tx);
  }
}
