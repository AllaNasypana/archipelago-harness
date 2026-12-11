import { decodeCursor, encodeCursor } from '../../../common/cursor.js';
import { isCalendarDate } from '../../../common/calendar-date.validator.js';

export type ContributionCursor = { date: string; id: string };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** The sort position of an item: `[date, id]`. */
export function formatContributionCursor(item: ContributionCursor): string {
  return encodeCursor([item.date, item.id]);
}

export function parseContributionCursor(
  raw: string,
): ContributionCursor | null {
  const values = decodeCursor(raw);
  if (values?.length !== 2) return null;
  const [date, id] = values;
  if (typeof date !== 'string' || !isCalendarDate(date)) return null;
  if (typeof id !== 'string' || !UUID.test(id)) return null;
  return { date, id };
}
