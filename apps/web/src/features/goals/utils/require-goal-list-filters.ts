import 'server-only';
import type { Locale } from '@/features/i18n';
import { goalListFilterSchema } from '../schemas/goal-list-filter-schema';
import type { GoalListFilters, ProjectFilterOption } from '../types';
import { normalizeGoalFilters } from './normalize-goal-filters';
import { requireAllProjects } from './require-all-projects';

/**
 * The URL's filters, normalized against the Projects (an invalid value or an unknown Project is no
 * filter), and as the schema parsed them: the list's query key (pattern 04).
 */
export async function requireGoalListFilters(
  locale: Locale,
  searchParams: Promise<Record<string, string | string[] | undefined>>,
): Promise<{
  filters: GoalListFilters;
  projects: ProjectFilterOption[] | null;
  parsed: GoalListFilters;
}> {
  const parsed = goalListFilterSchema.parse(await searchParams);
  const projects = await requireAllProjects(locale);
  return { filters: normalizeGoalFilters(parsed, projects), projects, parsed };
}
