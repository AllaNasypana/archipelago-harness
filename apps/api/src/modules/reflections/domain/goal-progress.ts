/**
 * With a plan (WR-AC-15): the Current Plan's Goals in its order, then those only in the Original.
 */
export function plannedGoalIdsOf(
  current: string[],
  original: string[],
): string[] {
  return [...new Set([...current, ...original])];
}

/**
 * Without a plan (WR-AC-16): the Goals with time as ordered, then those with only an Event, by ID.
 */
export function activeGoalIdsOf(
  withTime: string[],
  withEvent: string[],
): string[] {
  const timed = new Set(withTime);
  return [...withTime, ...withEvent.filter((id) => !timed.has(id)).sort()];
}

/** The Change of the week in percentage points; negative after a fall (BR-030). */
export function progressChangeOf(progress: {
  start: number;
  end: number;
}): number {
  return progress.end - progress.start;
}
