/** True when either date is absent, else `from <= to` (`YYYY-MM-DD` compares as text). */
export function isDateRangeOrdered({ from, to }: { from?: string; to?: string }): boolean {
  return from === undefined || to === undefined || from <= to;
}
