import 'server-only';
import { redirectIfSessionEnded } from '@/features/auth';
import type { Locale } from '@/features/i18n';
import { listEligibleGoals, type EligibleGoal } from '@/lib/api/list-eligible-goals';

/** The Goals a plan may take, for the gate; redirects itself, `null` is the Load error. */
export async function requireEligibleGoals(locale: Locale): Promise<EligibleGoal[] | null> {
  const result = await listEligibleGoals();
  if (result.ok) return result.data;
  await redirectIfSessionEnded(locale, result.error.code);
  return null;
}
