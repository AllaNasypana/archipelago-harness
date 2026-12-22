/**
 * BR-019: a plan holds 1 to 100 Goals; each has 1 to 100 Planned Attention, at most 100 in total
 * (D46).
 */
export const MIN_FOCUS_GOALS = 1;
export const MAX_FOCUS_GOALS = 100;
export const MIN_PLANNED_ATTENTION = 1;
export const MAX_PLANNED_ATTENTION = 100;
export const MAX_TOTAL_PLANNED_ATTENTION = 100;

/** BR-019 count and total of a plan's allocations: the reason it is refused, or `null`. */
export function planLimitsRefusalOf(
  allocations: number[],
): 'goal_count' | 'total_above_max' | null {
  if (
    allocations.length < MIN_FOCUS_GOALS ||
    allocations.length > MAX_FOCUS_GOALS
  )
    return 'goal_count';
  if (
    planTotalsOf(allocations).totalPlannedAttention >
    MAX_TOTAL_PLANNED_ATTENTION
  )
    return 'total_above_max';
  return null;
}

/** The total and the unallocated share of a plan; derived, never stored (BR-019). */
export function planTotalsOf(allocations: number[]): {
  totalPlannedAttention: number;
  unallocated: number;
} {
  const totalPlannedAttention = allocations.reduce(
    (sum, value) => sum + value,
    0,
  );
  return {
    totalPlannedAttention,
    unallocated: MAX_TOTAL_PLANNED_ATTENTION - totalPlannedAttention,
  };
}
