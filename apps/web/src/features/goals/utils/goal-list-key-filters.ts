import { searchParamsRecord } from '@/lib/utils/search-params-record';
import { goalListFilterSchema } from '../schemas/goal-list-filter-schema';
import type { GoalListFilters } from '../types';

/** The URL's filters through the schema only (pattern 04): an unknown Project id is kept, not normalized. */
export function goalListKeyFilters(params: URLSearchParams): GoalListFilters {
  return goalListFilterSchema.parse(searchParamsRecord(params));
}

export function sameGoalListFilters(a: GoalListFilters, b: GoalListFilters): boolean {
  return (
    a.view === b.view &&
    a.status === b.status &&
    a.projectId === b.projectId &&
    a.priority === b.priority
  );
}
