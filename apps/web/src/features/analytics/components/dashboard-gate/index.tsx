import type { ReactElement } from 'react';
import { requireEligibleGoals } from '@/features/focus';
import type { DashboardVersion } from '@/lib/api/get-dashboard';
import { dashboardQuerySchema } from '../../schemas/dashboard-query-schema';
import type { DashboardGateProps, DashboardVersionView } from '../../types';
import { nextStepView } from '../../utils/next-step-view';
import { requireDashboard } from '../../utils/require-dashboard';
import { requireNextStep } from '../../utils/require-next-step';
import { ComparisonTable } from './comparison-table';
import { DashboardLoadError } from './dashboard-load-error';
import { DashboardSections } from './dashboard-sections';
import { EmptyDashboard } from './empty-dashboard';
import { FocusGoalsSection } from './focus-goals-section';
import { InsightsSection } from './insights-section';
import { NoPlanComparison } from './no-plan-comparison';
import { PastWeekNotice } from './past-week-notice';
import { SummaryCards } from './summary-cards';

/**
 * The body of the Dashboard: cards, comparison, Focus Goals and Insights of one read, or the Empty
 * Dashboard of a Current Week with neither a plan nor time. A past week starts with its notice.
 */
export async function DashboardGate({
  locale,
  searchParams,
}: DashboardGateProps): Promise<ReactElement> {
  const { period } = dashboardQuerySchema.parse(await searchParams);
  const week = await requireDashboard(locale, period);
  if (!week) return <DashboardLoadError />;

  const { current, original, trackedMinutes } = week;
  const notice = <PastWeekNotice locale={locale} finalization={week.finalization} />;
  if (!current) {
    const isCurrent = week.period === 'current';
    const hasTime = trackedMinutes > 0;
    // A past week offers no next step, so nothing is read for it.
    const step = isCurrent ? await requireNextStep(locale, hasTime) : null;
    const view = step && nextStepView(locale, step, week.weekStart);
    const summary = <SummaryCards locale={locale} week={week} version={null} />;
    if (isCurrent && !hasTime) {
      // Without time the block is all there is, so an unknown step is a failed page.
      if (!view) return <DashboardLoadError />;
      return (
        <>
          {summary}
          <EmptyDashboard locale={locale} view={view} canAddContribution={step?.kind === 'plan'} />
        </>
      );
    }
    return (
      <>
        {notice}
        {summary}
        <NoPlanComparison locale={locale} week={week} link={view?.link ?? null} />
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
    <>
      {notice}
      <DashboardSections
        key={week.weekStart}
        current={viewOf(current)}
        original={original && original.version !== current.version ? viewOf(original) : null}
      />
    </>
  );
}
