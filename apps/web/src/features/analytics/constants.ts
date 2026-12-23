import type { DashboardPeriod } from './types';

export const DASHBOARD_PERIODS = ['current', 'previous'] as const satisfies DashboardPeriod[];
