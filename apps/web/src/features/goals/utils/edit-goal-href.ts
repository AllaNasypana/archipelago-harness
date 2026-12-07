import type { Locale } from '@/features/i18n';
import type { GoalListFilters } from '../types';
import { goalListHref } from './goal-list-href';

/** The Edit page opened from a list row: `from=list` plus the filters, as `goalListHref` writes them. */
export function editGoalHref(locale: Locale, id: string, filters: GoalListFilters): string {
  const [, search] = goalListHref(locale, filters).split('?');
  return `/${locale}/goals/${id}/edit?${search ? `from=list&${search}` : 'from=list'}`;
}
