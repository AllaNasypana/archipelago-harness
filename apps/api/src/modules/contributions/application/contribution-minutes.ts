import type { TransactionContext } from '../../../common/unit-of-work.js';
import type { ContributionRepository } from './contribution-repository.js';

export type GoalMinutes = { goalId: string; minutes: number };

export type GoalDayMinutes = { goalId: string; date: string; minutes: number };

/** Exact minutes of one Workspace per Goal and day of a range, or per Goal over all dates. */
export class ContributionMinutes {
  constructor(private readonly contributions: ContributionRepository) {}

  /** Any Goal state, as `allTimeByGoal`. */
  byGoalAndDay(
    query: { workspaceId: string; from: string; before: string },
    tx: TransactionContext,
  ): Promise<GoalDayMinutes[]> {
    return this.contributions.minutesByGoalAndDay(query, tx);
  }

  allTimeByGoal(
    query: { workspaceId: string; goalIds: string[] },
    tx: TransactionContext,
  ): Promise<GoalMinutes[]> {
    return this.contributions.allTimeMinutesByGoal(query, tx);
  }
}
