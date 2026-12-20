import 'server-only';
import { redirectIfSessionEnded } from '@/features/auth';
import type { Locale } from '@/features/i18n';
import { getCarryForward } from '@/lib/api/get-carry-forward';
import { getWeekOf } from '@/lib/api/get-week-of';
import type { CarryForward } from '../types';

/**
 * The plan of the preceding week the Create form opens on, with its week range; redirects itself,
 * `null` is the Load error, `{ carried: null }` is nothing to carry (US-06-09-web AC-1, 6, 7).
 */
export async function requireCarryForward(
  locale: Locale,
  week: string,
): Promise<CarryForward | null> {
  const carry = await getCarryForward(week);
  if (!carry.ok) {
    await redirectIfSessionEnded(locale, carry.error.code);
    return null;
  }
  const { plan, weekStart } = carry.data;
  if (!plan) return { carried: null };
  const range = await getWeekOf(weekStart);
  if (!range.ok) {
    await redirectIfSessionEnded(locale, range.error.code);
    return null;
  }
  return {
    carried: { weekStart, weekEnd: range.data.weekEnd, version: plan.version, goals: plan.goals },
  };
}
