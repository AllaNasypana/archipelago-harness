import type { ReactElement } from 'react';
import { requireTodayWeek } from '@/features/goals';
import type { Locale } from '@/features/i18n';
import { ContributionRangeTotal } from './contribution-range-total';

/** The range and total line with the api's week; no week, no line. */
export async function ContributionRangeTotalGate({
  locale,
}: {
  locale: Locale;
}): Promise<ReactElement | null> {
  const week = await requireTodayWeek(locale);
  return week === null ? null : <ContributionRangeTotal week={week} />;
}
