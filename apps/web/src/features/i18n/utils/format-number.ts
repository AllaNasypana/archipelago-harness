import { LOCALE_TAGS } from '../constants';
import type { Locale } from '../types';
import { formatMessage } from './format-message';
import { getMessages } from './messages';
import { plainSpaces } from './plain-spaces';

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

/** The text of a signed difference: the locale's "pp", a U+2212 minus, plain spaces. */
function percentagePoints(locale: Locale, value: number, fractionDigits: number): string {
  const number = new Intl.NumberFormat(LOCALE_TAGS[locale], {
    signDisplay: 'exceptZero',
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(value);
  return plainSpaces(
    formatMessage(getMessages(locale).common.percentagePoints, {
      value: number.replace('-', '−'),
    }),
  );
}

/**
 * A signed difference of two percentages with one decimal: 15 → "+15.0 pp", -10 → "−10.0 pp". A
 * value that rounds to zero is unsigned.
 */
export function formatPercentagePoints(locale: Locale, value: number): string {
  return percentagePoints(locale, value, 1);
}

/** A signed difference of two whole percentages: 15 → "+15 pp", 0 → "0 pp". */
export function formatWholePercentagePoints(locale: Locale, value: number): string {
  return percentagePoints(locale, value, 0);
}

/** A share given as 0-100 with one decimal; a non-zero share under 0.05 reads "<0.1%". */
export function formatShare(locale: Locale, value: number): string {
  if (value > 0 && value < 0.05) return `<${formatShare(locale, 0.1)}`;
  return plainSpaces(
    new Intl.NumberFormat(LOCALE_TAGS[locale], {
      style: 'percent',
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    }).format(value / 100),
  );
}
