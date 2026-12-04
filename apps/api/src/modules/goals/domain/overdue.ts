import type { GoalStatus } from './goal-filters.js';

/** FR-021, D13: Active, non-archived and a Deadline before today; both are `YYYY-MM-DD` dates (ADR-006). */
export function isOverdue(
  goal: { status: GoalStatus; archived: boolean; deadline: string | null },
  today: string,
): boolean {
  return (
    goal.status === 'active' &&
    !goal.archived &&
    goal.deadline !== null &&
    goal.deadline < today
  );
}
