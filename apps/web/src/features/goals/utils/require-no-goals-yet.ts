import 'server-only';
import type { Locale } from '@/features/i18n';
import type { GoalListFilters } from '../types';
import { hasGoalFilters } from './goal-list-href';
import { requireGoals } from './require-goals';
import { requireHasAnyGoal } from './require-has-any-goal';

/**
 * Whether the Workspace has no Goal at all ("No goals yet", D-03-24); `null` when a read failed.
 * Only the default view asks, and only an empty read makes the second read.
 */
export async function requireNoGoalsYet(
  locale: Locale,
  filters: GoalListFilters,
): Promise<boolean | null> {
  if (hasGoalFilters(filters)) return false;
  const goals = await requireGoals(locale, filters);
  if (goals === null) return null;
  if (goals.length > 0) return false;
  const hasAny = await requireHasAnyGoal(locale);
  return hasAny === null ? null : !hasAny;
}
