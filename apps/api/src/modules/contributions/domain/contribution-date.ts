/** BR-013: `YYYY-MM-DD` strings order like dates, so no timezone arithmetic is needed (ADR-017). */
export function isAfterToday(date: string, today: string): boolean {
  return date > today;
}
