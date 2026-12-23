import type { ReactElement } from 'react';
import { formatCalendarRange } from '@/features/i18n';
import { dashboardQuerySchema } from '../../schemas/dashboard-query-schema';
import type { DashboardGateProps } from '../../types';
import { requireDashboard } from '../../utils/require-dashboard';

export async function WeekRangeGate({
  locale,
  searchParams,
}: DashboardGateProps): Promise<ReactElement | null> {
  const { period } = dashboardQuerySchema.parse(await searchParams);
  const week = await requireDashboard(locale, period);
  if (!week) return null;

  return (
    <p className="page-subtitle numeric">
      {formatCalendarRange(locale, week.weekStart, week.weekEnd)}
    </p>
  );
}
