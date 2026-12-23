import type { ReactElement } from 'react';
import { dashboardQuerySchema } from '../../schemas/dashboard-query-schema';
import type { DashboardGateProps } from '../../types';
import { requireDashboard } from '../../utils/require-dashboard';
import { DashboardLoadError } from './dashboard-load-error';
import { SummaryCards } from './summary-cards';

export async function SummaryGate({
  locale,
  searchParams,
}: DashboardGateProps): Promise<ReactElement> {
  const { period } = dashboardQuerySchema.parse(await searchParams);
  const week = await requireDashboard(locale, period);

  return week ? <SummaryCards locale={locale} week={week} /> : <DashboardLoadError />;
}
