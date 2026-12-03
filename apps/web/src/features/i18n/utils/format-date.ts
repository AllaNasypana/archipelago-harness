import { LOCALE_TAGS } from '../constants';
import type { Locale } from '../types';

/** A calendar date (`YYYY-MM-DD`) as text; read in UTC, so no time zone shifts the day. */
export function formatCalendarDate(locale: Locale, isoDate: string): string {
  return new Intl.DateTimeFormat(LOCALE_TAGS[locale], {
    dateStyle: 'medium',
    timeZone: 'UTC',
  }).format(new Date(`${isoDate}T00:00:00Z`));
}
