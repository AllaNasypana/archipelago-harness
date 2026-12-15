import type { Locale } from '@/features/i18n';
import type { ProjectOption } from '@/types/project';
import { createGoalQuerySchema } from '../schemas/create-goal-query-schema';
import type { CreateGoalOrigin } from '../types';

type SearchQuery = Record<string, string | string[] | undefined>;

/** Where Create Goal was opened from: a usable `projectId` is the id of one of the Active Projects. */
export function resolveCreateGoalOrigin(
  locale: Locale,
  projects: ProjectOption[],
  query: SearchQuery,
): CreateGoalOrigin {
  const goalsHref = `/${locale}/goals`;
  const { projectId } = createGoalQuerySchema.parse(query);
  if (projectId === undefined) return { kind: 'goals', href: goalsHref };
  const project = projects.find((option) => option.id === projectId);
  if (!project) return { kind: 'unavailable', href: goalsHref };
  return { kind: 'project', href: `/${locale}/projects/${project.id}`, project };
}
