const MIN_YEAR = 1;
const MAX_YEAR = 9999;

/** A calendar date (`YYYY-MM-DD`) as UTC midnight; never the browser's time zone. */
export function toUtcDate(isoDate: string): Date {
  const [year = 0, month = 1, day = 1] = isoDate.split('-').map(Number);
  const date = new Date(0);
  date.setUTCFullYear(year, month - 1, day);
  return date;
}

/** A year as the four digits of an ISO date (`50` → `0050`). */
export function isoYear(year: number): string {
  return String(year).padStart(4, '0');
}

/** The UTC day of `date` as `YYYY-MM-DD`. */
export function toIsoDate(date: Date): string {
  const year = isoYear(date.getUTCFullYear());
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/** The years `year ± span`, ascending, clamped into 1–9999. */
export function yearRange(year: number, span: number): number[] {
  const first = Math.max(MIN_YEAR, year - span);
  const last = Math.min(MAX_YEAR, year + span);
  return Array.from({ length: last - first + 1 }, (_, index) => first + index);
}

/** `isoDate` moved into the months of `min` and `max`; the day is kept when the month fits. */
export function clampMonth(isoDate: string, min?: string, max?: string): string {
  if (min && isoDate.slice(0, 7) < min.slice(0, 7)) return min;
  if (max && isoDate.slice(0, 7) > max.slice(0, 7)) return max;
  return isoDate;
}

/** The first day of the month `delta` months from `isoDate`. */
export function shiftMonth(isoDate: string, delta: number): string {
  const date = toUtcDate(isoDate);
  date.setUTCDate(1);
  date.setUTCMonth(date.getUTCMonth() + delta);
  return toIsoDate(date);
}
