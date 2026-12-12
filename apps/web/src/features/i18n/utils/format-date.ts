import { LOCALE_TAGS } from '../constants';
import type { Locale } from '../types';

/** One calendar date (`YYYY-MM-DD`) as text; read in UTC, so no time zone shifts the day. */
function formatUtc(locale: Locale, isoDate: string, options: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat(LOCALE_TAGS[locale], { ...options, timeZone: 'UTC' }).format(
    new Date(`${isoDate}T00:00:00Z`),
  );
}

/**
 * Every whitespace character as a plain space. ICU versions differ in the spaces they emit
 * (U+2009, U+202F, U+00A0: Node 24 puts U+202F before "р."; Safari gives plain spaces), so
 * server-rendered text would not match the browser's and hydration would break.
 */
function plainSpaces(text: string): string {
  return text.replace(/\s/g, ' ');
}

/** A calendar date as text: "Nov 28, 2026". */
export function formatCalendarDate(locale: Locale, isoDate: string): string {
  return plainSpaces(formatUtc(locale, isoDate, { dateStyle: 'medium' }));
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

/** A calendar range as text, with plain spaces: "Nov 23 – 29, 2026", "23–29 лист. 2026 р.". */
export function formatCalendarRange(locale: Locale, from: string, to: string): string {
  return plainSpaces(
    new Intl.DateTimeFormat(LOCALE_TAGS[locale], {
      dateStyle: 'medium',
      timeZone: 'UTC',
    }).formatRange(new Date(`${from}T00:00:00Z`), new Date(`${to}T00:00:00Z`)),
  );
}

/** An instant with its time in the given IANA time zone: "Nov 27, 2026, 6:42 PM". */
export function formatDateTime(locale: Locale, instant: string, timeZone: string): string {
  return plainSpaces(
    new Intl.DateTimeFormat(LOCALE_TAGS[locale], {
      dateStyle: 'medium',
      timeStyle: 'short',
      timeZone,
    }).format(new Date(instant)),
  );
}
