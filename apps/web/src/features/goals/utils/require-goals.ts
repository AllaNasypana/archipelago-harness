import 'server-only';
import { cache } from 'react';
import { redirectIfSessionEnded } from '@/features/auth';
import type { Locale } from '@/features/i18n';
import type { Goal } from '@/lib/api/get-goal';
import { listGoals } from '@/lib/api/list-goals';
import type { GoalListFilters } from '../types';

// One NestJS read per request render and set of filters; React `cache` compares primitives, not objects.
export const readGoals = cache(
  (
    view: GoalListFilters['view'],
    status: GoalListFilters['status'],
    projectId: GoalListFilters['projectId'],
    priority: GoalListFilters['priority'],
  ) => listGoals({ view, status, projectId, priority }),
);

/** The Goals of the filters, `null` when they could not be read, a redirect when the session ended. */
export async function requireGoals(
  locale: Locale,
  { view, status, projectId, priority }: GoalListFilters,
): Promise<Goal[] | null> {
  const result = await readGoals(view, status, projectId, priority);
  if (result.ok) return result.data;
  await redirectIfSessionEnded(locale, result.error.code);
  return null;
}
