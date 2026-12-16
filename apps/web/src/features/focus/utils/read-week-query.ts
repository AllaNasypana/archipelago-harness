import { resolveLocale, type Locale } from '@/features/i18n';
import { weeklyFocusQuerySchema } from '../schemas/weekly-focus-query-schema';
import type { WeekGateProps, WeeklyFocusQuery } from '../types';

/** The locale, `week` and `tab` of a gate's props, awaited inside the gate's Suspense. */
export async function readWeekQuery({
  params,
  searchParams,
}: WeekGateProps): Promise<WeeklyFocusQuery & { locale: Locale }> {
  const locale = await resolveLocale(params);
  return { locale, ...weeklyFocusQuerySchema.parse(await searchParams) };
}
