import type { GoalListFilters, ProjectFilterOption } from '../types';

/** Drops a `projectId` that matches no Project (compared lower-cased) and keeps the option's own id. */
export function normalizeGoalFilters(
  { projectId, ...rest }: GoalListFilters,
  projects: Pick<ProjectFilterOption, 'id'>[] | null,
): GoalListFilters {
  const match = projectId
    ? projects?.find(({ id }) => id.toLowerCase() === projectId.toLowerCase())
    : undefined;
  return match ? { ...rest, projectId: match.id } : rest;
}
