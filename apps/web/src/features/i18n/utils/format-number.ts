import { LOCALE_TAGS } from '../constants';
import type { Locale } from '../types';

/** A whole number with the locale's grouping, e.g. 1234 → "1,234". */
export function formatInteger(locale: Locale, value: number): string {
  return new Intl.NumberFormat(LOCALE_TAGS[locale]).format(value);
}

/** A percentage given as 0-100, e.g. 72 → "72%". */
export function formatPercent(locale: Locale, value: number): string {
  return new Intl.NumberFormat(LOCALE_TAGS[locale], { style: 'percent' }).format(value / 100);
}

/** A signed percentage given as -100 to 100, zero unsigned: 7 → "+7%", -5 → "-5%". */
export function formatSignedPercent(locale: Locale, value: number): string {
  return new Intl.NumberFormat(LOCALE_TAGS[locale], {
    style: 'percent',
    signDisplay: 'exceptZero',
  }).format(value / 100);
}
