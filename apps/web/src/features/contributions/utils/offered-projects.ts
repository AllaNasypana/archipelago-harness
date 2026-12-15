import type { ProjectOption } from '@/types/project';
import type { FilterProject, GoalOption } from '../types';

/** The Projects that own an offered Goal, in the order of `projects` (the api's). */
export function offeredProjects(projects: FilterProject[], goals: GoalOption[]): ProjectOption[] {
  const offered = new Set(goals.map(({ projectId }) => projectId));
  return projects.filter(({ id }) => offered.has(id)).map(({ id, name }) => ({ id, name }));
}
