import type { DashboardWeek } from '@/lib/api/get-dashboard';
import type { SummaryShares } from '../types';

export function summaryShares({ current }: DashboardWeek): SummaryShares {
  if (current === null) return { reason: 'noPlan' };
  const { focus, focusMinutes, unplanned, unplannedMinutes } = current;
  // The shares are `null` exactly when no time is tracked (BR-025).
  if (focus === null || unplanned === null) return { reason: 'noActual' };
  return { reason: null, focus, focusMinutes, unplanned, unplannedMinutes };
}
