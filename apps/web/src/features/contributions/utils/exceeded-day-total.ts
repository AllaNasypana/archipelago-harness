import { DAY_MINUTES } from '../constants';
import type { DurationResult } from '../types';

/** The day's minutes with the entered Duration when they are more than 24 h, else `null` (BR-012). */
export function exceededDayTotal(dayTotalMinutes: number, duration: DurationResult): number | null {
  if (!duration.ok) return null;
  const sum = dayTotalMinutes + duration.minutes;
  return sum > DAY_MINUTES ? sum : null;
}
