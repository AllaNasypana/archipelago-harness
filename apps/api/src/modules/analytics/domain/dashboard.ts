export const DASHBOARD_PERIODS = ['current', 'previous'] as const;
export type DashboardPeriod = (typeof DASHBOARD_PERIODS)[number];

export const WEEK_FINALIZATIONS = [
  'not_finalized',
  'finalized',
  'outside_reflection',
] as const;
export type WeekFinalization = (typeof WEEK_FINALIZATIONS)[number];

/** Actual minus Planned in percentage points, unrounded (BR-027). */
export function deviationOf(
  actual: number | null,
  plannedAttention: number,
): number | null {
  return actual === null ? null : actual - plannedAttention;
}
