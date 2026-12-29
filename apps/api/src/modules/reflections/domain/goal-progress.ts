/**
 * The reviewed Goals (WR-AC-15, WR-AC-16), each once at its first place: the planned ones as given
 * (none without a plan), then those with time as given, then those with only an Event, by ID.
 */
export function reviewedGoalIdsOf({
  planned,
  withTime,
  withEvent,
}: {
  planned: string[];
  withTime: string[];
  withEvent: string[];
}): string[] {
  return [...new Set([...planned, ...withTime, ...[...withEvent].sort()])];
}

/** The Change of the week in percentage points; negative after a fall (BR-030). */
export function progressChangeOf(progress: {
  start: number;
  end: number;
}): number {
  return progress.end - progress.start;
}
