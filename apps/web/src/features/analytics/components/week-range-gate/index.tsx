import type { ReactElement } from 'react';
import { formatCalendarRange } from '@/features/i18n';
import { dashboardQuerySchema } from '../../schemas/dashboard-query-schema';
import type { DashboardGateProps } from '../../types';
import { requireDashboard } from '../../utils/require-dashboard';
import { KeptContent } from '../kept-content';

export async function WeekRangeGate({
  locale,
  searchParams,
}: DashboardGateProps): Promise<ReactElement> {
  const { period } = dashboardQuerySchema.parse(await searchParams);
  const week = await requireDashboard(locale, period);
  return (
    <KeptContent isFailed={!week}>
      {week ? (
        <p className="page-subtitle numeric">
          {formatCalendarRange(locale, week.weekStart, week.weekEnd)}
        </p>
      ) : null}
    </KeptContent>
  );
}
