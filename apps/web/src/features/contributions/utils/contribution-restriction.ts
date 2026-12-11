import type { ContributionRestriction } from '../types';

/** Why a row is read-only (CON-AC-18, CON-AC-26–28); finalized wins over the archived kinds. */
export function contributionRestriction({
  weekFinalized,
  goal,
  project,
}: {
  weekFinalized: boolean;
  goal: { archived: boolean };
  project: { archived: boolean };
}): ContributionRestriction {
  if (weekFinalized) return 'finalized';
  if (goal.archived && project.archived) return 'both-archived';
  if (project.archived) return 'project-archived';
  if (goal.archived) return 'goal-archived';
  return null;
}
