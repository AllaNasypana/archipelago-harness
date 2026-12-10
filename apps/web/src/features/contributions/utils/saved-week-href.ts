import type { Locale } from '@/features/i18n';
import type { Today } from '@/lib/api/get-today';
import { contributionListHref } from './contribution-filters';

/** The list of the entry's week, bare when it is the current week (ADR-014 → Web). */
export function savedWeekHref(
  locale: Locale,
  entryWeek: { weekStart: string; weekEnd: string },
  currentWeek: Today,
): string {
  return contributionListHref(
    locale,
    entryWeek.weekStart === currentWeek.weekStart
      ? {}
      : { from: entryWeek.weekStart, to: entryWeek.weekEnd },
  );
}
