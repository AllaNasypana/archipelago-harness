import type { ReactElement } from 'react';
import { LockBadge } from '@/components/ui/lock-badge';
import { getMessages } from '@/features/i18n';
import { dashboardQuerySchema } from '../../schemas/dashboard-query-schema';
import type { DashboardGateProps } from '../../types';
import { requireDashboard } from '../../utils/require-dashboard';
import { KeptContent } from '../kept-content';

/** The status of a past week beside the page title, by text; nothing on the Current Week. */
export async function PastWeekBadgeGate({
  locale,
  searchParams,
}: DashboardGateProps): Promise<ReactElement> {
  const { period } = dashboardQuerySchema.parse(await searchParams);
  const week = await requireDashboard(locale, period);
  if (!week?.finalization) return <KeptContent isFailed={!week}>{null}</KeptContent>;

  const { dashboard, focus } = getMessages(locale);
  const label =
    week.finalization === 'not_finalized' ? focus.page.badge.past : dashboard.pastWeek.badge;

  return (
    <KeptContent isFailed={false}>
      {week.finalization === 'finalized' ? (
        <LockBadge>{focus.page.badge.finalized}</LockBadge>
      ) : (
        <span className="badge badge-neutral whitespace-nowrap">{label}</span>
      )}
    </KeptContent>
  );
}
