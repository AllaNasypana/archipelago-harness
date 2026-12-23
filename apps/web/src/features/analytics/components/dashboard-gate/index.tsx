import type { ReactElement } from 'react';
import { requireEligibleGoals } from '@/features/focus';
import type { DashboardVersion } from '@/lib/api/get-dashboard';
import { dashboardQuerySchema } from '../../schemas/dashboard-query-schema';
import type { DashboardGateProps, DashboardVersionView } from '../../types';
import { requireDashboard } from '../../utils/require-dashboard';
import { ComparisonTable } from './comparison-table';
import { DashboardLoadError } from './dashboard-load-error';
import { DashboardSections } from './dashboard-sections';
import { FocusGoalsSection } from './focus-goals-section';
import { InsightsSection } from './insights-section';
import { NoPlanComparison } from './no-plan-comparison';
import { SummaryCards } from './summary-cards';

/** The body of the Dashboard: cards, comparison, Focus Goals and Insights of one read. */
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

  // Missing Activity depends on the week's tracked time alone, so one answer serves both versions.
  const canAddContribution =
    week.period === 'current' &&
    current.insights.some((insight) => insight.kind === 'missing_activity') &&
    Boolean((await requireEligibleGoals(locale))?.length);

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
    insights: (
      <InsightsSection
        locale={locale}
        week={week}
        version={version}
        canAddContribution={canAddContribution}
      />
    ),
  });

  return (
    <DashboardSections
      key={week.weekStart}
      current={viewOf(current)}
      original={original && original.version !== current.version ? viewOf(original) : null}
    />
  );
}
