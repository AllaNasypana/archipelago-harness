import type { ReactElement } from 'react';
import { requireTodayWeek } from '@/features/goals';
import type { Locale } from '@/features/i18n';
import { ContributionSavedLine } from './contribution-saved-line';

/** Reads the api's current week for the line; an unreadable week gives a line that shows nothing. */
export async function ContributionSavedGate({ locale }: { locale: Locale }): Promise<ReactElement> {
  const currentWeek = await requireTodayWeek(locale);
  return <ContributionSavedLine locale={locale} currentWeek={currentWeek} />;
}
