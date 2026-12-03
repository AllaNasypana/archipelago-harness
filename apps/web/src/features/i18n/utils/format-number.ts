import { LOCALE_TAGS } from '../constants';
import type { Locale } from '../types';

/** A percentage given as 0-100, e.g. 72 → "72%". */
export function formatPercent(locale: Locale, value: number): string {
  return new Intl.NumberFormat(LOCALE_TAGS[locale], { style: 'percent' }).format(value / 100);
}
