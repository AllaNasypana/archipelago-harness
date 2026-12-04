import { LOCALE_TAGS } from '../constants';
import type { Locale, PluralMessage } from '../types';
import { formatInteger } from './format-number';
import { formatMessage } from './format-message';

/** The text of `count`'s CLDR plural category (`other` when the message lacks it), `{count}` filled. */
export function formatPlural(locale: Locale, messages: PluralMessage, count: number): string {
  const category = new Intl.PluralRules(LOCALE_TAGS[locale]).select(count);
  return formatMessage(messages[category] ?? messages.other, {
    count: formatInteger(locale, count),
  });
}
