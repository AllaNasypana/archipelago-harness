import { DAY_MINUTES } from '../constants';
import type { DurationResult } from '../types';

const HOURS_MAX = 24;
const MINUTES_MAX = 59;
const DIGITS = /^\d+$/;

/** Hours and Minutes as typed (empty counts as 0) to one Duration in minutes, 1–1440 (C4). */
export function toDurationMinutes(hours: string, minutes: string): DurationResult {
  const hoursText = hours.trim() || '0';
  const minutesText = minutes.trim() || '0';
  if (!DIGITS.test(hoursText) || !DIGITS.test(minutesText) || Number(hoursText) > HOURS_MAX) {
    return { ok: false, code: 'duration_range' };
  }
  if (Number(minutesText) > MINUTES_MAX) return { ok: false, code: 'minutes_range' };
  const total = Number(hoursText) * 60 + Number(minutesText);
  return total >= 1 && total <= DAY_MINUTES
    ? { ok: true, minutes: total }
    : { ok: false, code: 'duration_range' };
}
