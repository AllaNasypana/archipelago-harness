import 'server-only';
import type { Locale } from '@/features/i18n';
import type { GoalListFilters } from '../types';
import { hasGoalFilters } from './goal-list-href';
import { requireHasAnyGoal } from './require-has-any-goal';

/**
 * Whether the Workspace has no Goal at all ("No goals yet", D-03-43); `null` when the read failed.
 * Only a URL with no filter asks, and it asks once per render.
 */
export async function requireNoGoalsYet(
  locale: Locale,
  filters: GoalListFilters,
): Promise<boolean | null> {
  if (hasGoalFilters(filters)) return false;
  const hasAny = await requireHasAnyGoal(locale);
  return hasAny === null ? null : !hasAny;
}
