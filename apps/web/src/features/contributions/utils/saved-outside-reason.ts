import type { Today } from '@/lib/api/get-today';
import type { ContributionFilters, SavedContribution } from '../types';

/** Why the saved entry is not in the list as shown; dates are decided first (AC-1, D-04-09). */
export function savedOutsideReason(
  entry: Pick<SavedContribution, 'date' | 'goalId' | 'projectId'>,
  filters: ContributionFilters,
  currentWeek: Today,
): 'dates' | 'filters' | null {
  const hasDates = filters.from !== undefined || filters.to !== undefined;
  const from = hasDates ? filters.from : currentWeek.weekStart;
  const to = hasDates ? filters.to : currentWeek.weekEnd;
  if ((from !== undefined && entry.date < from) || (to !== undefined && entry.date > to)) {
    return 'dates';
  }
  const differs = (filter: string | undefined, id: string) =>
    filter !== undefined && filter !== id.toLowerCase();
  return differs(filters.projectId, entry.projectId) || differs(filters.goalId, entry.goalId)
    ? 'filters'
    : null;
}
