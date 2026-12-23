import type { DashboardWeek } from '@/lib/api/get-dashboard';

/** The current week 23-29 November 2026: 1230 tracked minutes, 60% of them on the plan. */
export function dashboardWeek(overrides: Partial<DashboardWeek> = {}): DashboardWeek {
  return {
    period: 'current',
    weekStart: '2026-11-23',
    weekEnd: '2026-11-29',
    trackedMinutes: 1230,
    current: { focus: 60, focusMinutes: 738, unplanned: 40, unplannedMinutes: 492 },
    ...overrides,
  };
}
