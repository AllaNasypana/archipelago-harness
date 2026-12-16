import 'server-only';
import { redirectIfSessionEnded } from '@/features/auth';
import type { Locale } from '@/features/i18n';
import { getWeeklyPlan, type WeeklyPlanRead } from '@/lib/api/get-weekly-plan';

/** The plan of a week for the gate; redirects itself, `null` is the Load error. */
export async function requireWeeklyPlan(
  locale: Locale,
  week: string,
): Promise<WeeklyPlanRead | null> {
  const result = await getWeeklyPlan(week);
  if (result.ok) return result.data;
  await redirectIfSessionEnded(locale, result.error.code);
  return null;
}
