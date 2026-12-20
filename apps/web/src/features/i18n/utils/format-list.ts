import { LOCALE_TAGS } from '../constants';
import type { Locale } from '../types';
import { plainSpaces } from './plain-spaces';

/** Items joined as a sentence list: "A, B, and C" (en), "A, B і C" (uk). */
export function formatList(locale: Locale, items: string[]): string {
  return plainSpaces(
    new Intl.ListFormat(LOCALE_TAGS[locale], { type: 'conjunction', style: 'long' }).format(items),
  );
}
