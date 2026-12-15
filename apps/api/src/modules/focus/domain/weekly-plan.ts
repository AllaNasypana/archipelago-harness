/** BR-019: a plan holds 1 to 5 Goals, each 1 to 100 Planned Attention, 100 in total at most. */
export const MIN_FOCUS_GOALS = 1;
export const MAX_FOCUS_GOALS = 5;
export const MIN_PLANNED_ATTENTION = 1;
export const MAX_PLANNED_ATTENTION = 100;
export const MAX_TOTAL_PLANNED_ATTENTION = 100;

/** Needs Review is derived, never stored (BR-019): the total is below 100. */
export function planTotalsOf(allocations: number[]): {
  totalPlannedAttention: number;
  unallocated: number;
  needsReview: boolean;
} {
  const totalPlannedAttention = allocations.reduce(
    (sum, value) => sum + value,
    0,
  );
  return {
    totalPlannedAttention,
    unallocated: MAX_TOTAL_PLANNED_ATTENTION - totalPlannedAttention,
    needsReview: totalPlannedAttention < MAX_TOTAL_PLANNED_ATTENTION,
  };
}
