import { splitMinutes } from '@/lib/utils/split-minutes';
import type { Locale } from '../types';
import { formatInteger } from './format-number';
import { formatMessage } from './format-message';
import { getMessages } from './messages';

/** A whole-minute duration as "2 h 30 min"; a zero part is left out and 0 is "0 min". */
export function formatDuration(locale: Locale, totalMinutes: number): string {
  const { hours, minutes } = splitMinutes(totalMinutes);
  const text = getMessages(locale).common.duration;
  const values = { hours: formatInteger(locale, hours), minutes: formatInteger(locale, minutes) };

  if (hours === 0) return formatMessage(text.minutes, values);
  if (minutes === 0) return formatMessage(text.hours, values);
  return formatMessage(text.hoursMinutes, values);
}
