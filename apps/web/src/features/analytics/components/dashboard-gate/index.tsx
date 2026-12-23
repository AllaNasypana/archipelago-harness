import type { ReactElement } from 'react';
import type { DashboardVersion } from '@/lib/api/get-dashboard';
import { dashboardQuerySchema } from '../../schemas/dashboard-query-schema';
import type { DashboardGateProps, DashboardVersionView } from '../../types';
import { requireDashboard } from '../../utils/require-dashboard';
import { ComparisonTable } from './comparison-table';
import { DashboardLoadError } from './dashboard-load-error';
import { DashboardSections } from './dashboard-sections';
import { FocusGoalsSection } from './focus-goals-section';
import { NoPlanComparison } from './no-plan-comparison';
import { SummaryCards } from './summary-cards';

/** The body of the Dashboard: Summary Cards, Attention Comparison and Focus Goals of one read. */
export async function DashboardGate({
  locale,
  searchParams,
}: DashboardGateProps): Promise<ReactElement> {
  const { period } = dashboardQuerySchema.parse(await searchParams);
  const week = await requireDashboard(locale, period);
  if (!week) return <DashboardLoadError />;

  const { current, original, trackedMinutes } = week;
  if (!current) {
    return (
      <>
        <SummaryCards locale={locale} week={week} version={null} />
        <NoPlanComparison locale={locale} period={week.period} hasTime={trackedMinutes > 0} />
      </>
    );
  }

  const viewOf = (version: DashboardVersion): DashboardVersionView => ({
    number: version.version,
    summary: <SummaryCards locale={locale} week={week} version={version} />,
    comparison: (
      <ComparisonTable
        locale={locale}
        period={week.period}
        version={version}
        trackedMinutes={trackedMinutes}
      />
    ),
    focusGoals: <FocusGoalsSection locale={locale} period={week.period} version={version} />,
  });

  return (
    <DashboardSections
      key={week.weekStart}
      current={viewOf(current)}
      original={original && original.version !== current.version ? viewOf(original) : null}
    />
  );
}
