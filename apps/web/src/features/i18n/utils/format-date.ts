import { LOCALE_TAGS } from '../constants';
import type { Locale } from '../types';

/** One calendar date (`YYYY-MM-DD`) as text; read in UTC, so no time zone shifts the day. */
function formatUtc(locale: Locale, isoDate: string, options: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat(LOCALE_TAGS[locale], { ...options, timeZone: 'UTC' }).format(
    new Date(`${isoDate}T00:00:00Z`),
  );
}

/** A calendar date as text: "Nov 28, 2026". */
export function formatCalendarDate(locale: Locale, isoDate: string): string {
  return formatUtc(locale, isoDate, { dateStyle: 'medium' });
}

/** The month name: "November". */
export function formatMonthName(locale: Locale, isoDate: string): string {
  return formatUtc(locale, isoDate, { month: 'long' });
}

/** The year: "2026". */
export function formatCalendarYear(locale: Locale, isoDate: string): string {
  return formatUtc(locale, isoDate, { year: 'numeric' });
}

/** The month with its year: "November 2026". */
export function formatMonthYear(locale: Locale, isoDate: string): string {
  return formatUtc(locale, isoDate, { year: 'numeric', month: 'long' });
}

/** The short weekday: "Sat". */
export function formatWeekdayShort(locale: Locale, isoDate: string): string {
  return formatUtc(locale, isoDate, { weekday: 'short' });
}

/** The long weekday: "Saturday". */
export function formatWeekdayLong(locale: Locale, isoDate: string): string {
  return formatUtc(locale, isoDate, { weekday: 'long' });
}

/** The whole day: "Saturday, November 28, 2026". */
export function formatCalendarDay(locale: Locale, isoDate: string): string {
  return formatUtc(locale, isoDate, { dateStyle: 'full' });
}
