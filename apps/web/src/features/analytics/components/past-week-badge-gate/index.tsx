import type { ReactElement } from 'react';
import { LockBadge } from '@/components/ui/lock-badge';
import { getMessages } from '@/features/i18n';
import { dashboardQuerySchema } from '../../schemas/dashboard-query-schema';
import type { DashboardGateProps } from '../../types';
import { requireDashboard } from '../../utils/require-dashboard';

/** The status of a past week beside the page title, by text; nothing on the Current Week. */
export async function PastWeekBadgeGate({
  locale,
  searchParams,
}: DashboardGateProps): Promise<ReactElement | null> {
  const { period } = dashboardQuerySchema.parse(await searchParams);
  const week = await requireDashboard(locale, period);
  if (!week?.finalization) return null;

  const { dashboard, focus } = getMessages(locale);
  if (week.finalization === 'finalized') {
    return <LockBadge>{focus.page.badge.finalized}</LockBadge>;
  }
  const label =
    week.finalization === 'not_finalized' ? focus.page.badge.past : dashboard.pastWeek.badge;

  return <span className="badge badge-neutral whitespace-nowrap">{label}</span>;
}
