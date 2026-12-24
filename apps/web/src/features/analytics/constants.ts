import type { DashboardPeriod } from './types';

export const UPDATED_LINE_MS = 5_000;
export const DASHBOARD_PERIODS = ['current', 'previous'] as const satisfies DashboardPeriod[];
export const COMPARISON_TITLE_ID = 'dashboard-comparison-title';
export const FOCUS_GOALS_TITLE_ID = 'dashboard-focus-goals-title';
export const INSIGHTS_TITLE_ID = 'dashboard-insights-title';
