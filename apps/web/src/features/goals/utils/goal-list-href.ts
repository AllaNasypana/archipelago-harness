import type { Locale } from '@/features/i18n';
import type { GoalListFilters } from '../types';

/** The Goals List path with the normalized filters; `view` is omitted for Active. */
export function goalListHref(
  locale: Locale,
  { view, status, projectId, priority }: GoalListFilters,
) {
  const query = new URLSearchParams();
  if (view !== 'active') query.set('view', view);
  if (status) query.set('status', status);
  if (projectId) query.set('projectId', projectId);
  if (priority) query.set('priority', priority);
  const search = query.toString();
  return search ? `/${locale}/goals?${search}` : `/${locale}/goals`;
}

/** Whether the normalized state differs from the default. */
export function hasGoalFilters({ view, status, projectId, priority }: GoalListFilters): boolean {
  return view !== 'active' || Boolean(status || projectId || priority);
}
