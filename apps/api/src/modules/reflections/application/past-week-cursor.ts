import { isCalendarDate } from '../../../common/calendar-date.validator.js';
import { decodeCursor, encodeCursor } from '../../../common/cursor.js';
import { isMonday } from '../../weeks/contracts/index.js';

/** The sort position of a past week: its Monday, unique in a Workspace (BR-018). */
export function formatPastWeekCursor(weekStart: string): string {
  return encodeCursor([weekStart]);
}

export function parsePastWeekCursor(raw: string): string | null {
  const values = decodeCursor(raw);
  if (values?.length !== 1) return null;
  const [weekStart] = values;
  if (typeof weekStart !== 'string' || !isCalendarDate(weekStart)) return null;
  return isMonday(weekStart) ? weekStart : null;
}
