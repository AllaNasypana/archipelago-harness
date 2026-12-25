import { showDashboardRead } from '@/features/analytics/utils/dashboard-read-store';

let reads = 0;

/** Reports a new good read of the fixture week, as the reporter of the Dashboard body would. */
export const reportShown = () =>
  showDashboardRead({
    id: `shown-${(reads += 1)}`,
    week: { weekStart: '2026-11-23', snapshot: 'shown' },
  });
