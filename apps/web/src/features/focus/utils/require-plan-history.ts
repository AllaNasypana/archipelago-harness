import 'server-only';
import { redirectIfSessionEnded } from '@/features/auth';
import type { Locale } from '@/features/i18n';
import { listWeeklyPlanVersions, type PlanHistory } from '@/lib/api/list-weekly-plan-versions';

/** The versions of a week for the gate; redirects itself, `null` is the Load error. */
export async function requirePlanHistory(
  locale: Locale,
  week: string,
): Promise<PlanHistory | null> {
  const result = await listWeeklyPlanVersions(week);
  if (result.ok) return result.data;
  await redirectIfSessionEnded(locale, result.error.code);
  return null;
}
