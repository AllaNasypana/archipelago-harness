/** The last plannable week is this many weeks after the current one (BR-020 D40). */
export const PLAN_HORIZON_WEEKS = 4;

export interface PlanningRangeValue {
  currentWeekStart: string;
  lastPlannableWeekStart: string;
}

/** Whether the Monday lies in the inclusive range; `YYYY-MM-DD` order is date order. */
export function isPlannable(
  weekStart: string,
  range: PlanningRangeValue,
): boolean {
  return (
    range.currentWeekStart <= weekStart &&
    weekStart <= range.lastPlannableWeekStart
  );
}

/** Why the Monday cannot be planned, or `null` when it can (D-06-14). */
export function planningRefusalOf(
  weekStart: string,
  range: PlanningRangeValue,
): 'week_in_past' | 'week_beyond_planning_range' | null {
  if (isPlannable(weekStart, range)) return null;
  return weekStart < range.currentWeekStart
    ? 'week_in_past'
    : 'week_beyond_planning_range';
}

/** The Monday when it lies in the inclusive bounds, else `null` (AC-2). */
export function withinReadableWeeks(
  weekStart: string,
  bounds: { first: string; last: string },
): string | null {
  const inside = bounds.first <= weekStart && weekStart <= bounds.last;
  return inside ? weekStart : null;
}
