import 'server-only';
import { redirectIfSessionEnded } from '@/features/auth';
import type { Locale } from '@/features/i18n';
import { getWeekReview, type WeekReview } from '@/lib/api/get-week-review';
import { redirectToOverview } from './redirect-to-overview';

/** The review of the week; `null` is the Load error. */
export async function requireWeekReview(locale: Locale, week: string): Promise<WeekReview | null> {
  const result = await getWeekReview(week);
  if (result.ok) return result.data;
  // The one `400` of this read is on `week`: a value the api refuses.
  if (result.status === 400) redirectToOverview(locale);
  await redirectIfSessionEnded(locale, result.error.code);
  return null;
}
