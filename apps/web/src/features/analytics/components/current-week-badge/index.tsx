import type { ReactElement } from 'react';
import { getMessages } from '@/features/i18n';
import { dashboardQuerySchema } from '../../schemas/dashboard-query-schema';
import type { DashboardGateProps } from '../../types';

/** From the URL only, so it also stands while the week is read and on the Load error. */
export async function CurrentWeekBadge({
  locale,
  searchParams,
}: DashboardGateProps): Promise<ReactElement | null> {
  const { period } = dashboardQuerySchema.parse(await searchParams);
  if (period === 'previous') return null;

  return (
    <span className="badge badge-success whitespace-nowrap">
      {getMessages(locale).dashboard.currentWeekBadge}
    </span>
  );
}
