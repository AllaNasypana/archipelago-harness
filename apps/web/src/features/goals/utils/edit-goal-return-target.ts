import type { Locale } from '@/features/i18n';
import { editGoalReturnSchema } from '../schemas/edit-goal-return-schema';
import { goalListFilterSchema } from '../schemas/goal-list-filter-schema';
import type { EditGoalReturnTarget } from '../types';
import { goalListHref } from './goal-list-href';

/** One of two fixed destinations: the list in its filters, or Details; no query value becomes a path. */
export function editGoalReturnTarget(
  locale: Locale,
  goalId: string,
  query: Record<string, string | string[] | undefined>,
): EditGoalReturnTarget {
  const { from } = editGoalReturnSchema.parse(query);
  if (from === 'list') {
    return { href: goalListHref(locale, goalListFilterSchema.parse(query)), toList: true };
  }
  return { href: `/${locale}/goals/${goalId}`, toList: false };
}
