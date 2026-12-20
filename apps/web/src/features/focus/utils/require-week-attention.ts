import 'server-only';
import { redirectIfSessionEnded } from '@/features/auth';
import type { Locale } from '@/features/i18n';
import { getWeekAttention, type WeekAttention } from '@/lib/api/get-week-attention';

/** The attention of a week for the gate; redirects itself, `null` is the Load error. */
export async function requireWeekAttention(
  locale: Locale,
  week: string,
): Promise<WeekAttention | null> {
  const result = await getWeekAttention(week);
  if (result.ok) return result.data;
  await redirectIfSessionEnded(locale, result.error.code);
  return null;
}
