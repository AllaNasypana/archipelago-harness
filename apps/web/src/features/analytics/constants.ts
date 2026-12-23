import type { DashboardPeriod } from './types';

export const DASHBOARD_PERIODS = ['current', 'previous'] as const satisfies DashboardPeriod[];
export const COMPARISON_TITLE_ID = 'dashboard-comparison-title';
