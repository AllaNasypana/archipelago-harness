import type { ContributionRestriction } from '../types';

/**
 * Why a row is read-only (CON-AC-18, CON-AC-26–28); finalized, then the archived kinds, then
 * Completed (D-05-25).
 */
export function contributionRestriction({
  weekFinalized,
  goal,
  project,
}: {
  weekFinalized: boolean;
  goal: { archived: boolean; completed: boolean };
  project: { archived: boolean };
}): ContributionRestriction {
  if (weekFinalized) return 'finalized';
  if (goal.archived && project.archived) return 'both-archived';
  if (project.archived) return 'project-archived';
  if (goal.archived) return 'goal-archived';
  if (goal.completed) return 'goal-completed';
  return null;
}
