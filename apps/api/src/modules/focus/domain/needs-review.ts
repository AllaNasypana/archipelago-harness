import { MAX_TOTAL_PLANNED_ATTENTION } from './weekly-plan.js';

export type NeedsReviewReason = 'unallocated' | 'inactive_goals';

export type InactiveGoalFacts = {
  goalId: string;
  archived: boolean;
  projectArchived: boolean;
  completed: boolean;
  latestCompletedAt: Date | null;
};

/**
 * The Goals that make the Current Plan of a current or future week need a review (BR-019 D44):
 * archived, of an archived Project, or Completed. A Goal completed in the plan's own week is
 * exempt, also once archived (BR-018, D-06-30); a Completed Goal with no recorded completion
 * is not.
 */
export function inactiveGoalIdsOf(input: {
  appliesToWeek: boolean;
  week: { start: Date; end: Date } | null;
  goals: readonly InactiveGoalFacts[];
}): string[] {
  const { appliesToWeek, week, goals } = input;
  if (!appliesToWeek) return [];
  const completedInWeek = (goal: InactiveGoalFacts) =>
    goal.completed &&
    goal.latestCompletedAt !== null &&
    week !== null &&
    week.start <= goal.latestCompletedAt &&
    goal.latestCompletedAt < week.end;
  return goals
    .filter(
      (goal) =>
        (goal.archived || goal.projectArchived || goal.completed) &&
        !completedInWeek(goal),
    )
    .map((goal) => goal.goalId);
}

/** The one place of the Needs Review rule: the total below 100, then inactive Goals. */
export function needsReviewOf(input: {
  totalPlannedAttention: number;
  inactiveGoalIds: readonly string[];
}): { needsReview: boolean; needsReviewReasons: NeedsReviewReason[] } {
  const needsReviewReasons: NeedsReviewReason[] = [];
  if (input.totalPlannedAttention < MAX_TOTAL_PLANNED_ATTENTION) {
    needsReviewReasons.push('unallocated');
  }
  if (input.inactiveGoalIds.length > 0) {
    needsReviewReasons.push('inactive_goals');
  }
  return { needsReview: needsReviewReasons.length > 0, needsReviewReasons };
}
