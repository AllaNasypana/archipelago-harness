import type { ReactElement } from 'react';
import type { Locale } from '@/features/i18n';
import type { DashboardVersion, DashboardWeek } from '@/lib/api/get-dashboard';
import type { DashboardVersionView, NextStep } from '../../types';
import { nextStepView } from '../../utils/next-step-view';
import { ComparisonTable } from './comparison-table';
import { DashboardSections } from './dashboard-sections';
import { EmptyDashboard } from './empty-dashboard';
import { FocusGoalsSection } from './focus-goals-section';
import { InsightsSection } from './insights-section';
import { NoPlanComparison } from './no-plan-comparison';
import { PastWeekNotice } from './past-week-notice';
import { SummaryCards } from './summary-cards';

type DashboardContentProps = {
  locale: Locale;
  week: DashboardWeek;
  /** The next step of a Current Week without a plan, else `null`. */
  step: NextStep | null;
  canAddContribution: boolean;
};

/** The sections of a read that succeeded. Synchronous: it reads nothing. */
export function DashboardContent({
  locale,
  week,
  step,
  canAddContribution,
}: DashboardContentProps): ReactElement {
  const { current, original, trackedMinutes } = week;
  const notice = <PastWeekNotice locale={locale} finalization={week.finalization} />;
  if (!current) {
    const view = step && nextStepView(locale, step, week.weekStart);
    const summary = <SummaryCards locale={locale} week={week} version={null} />;
    if (week.period === 'current' && trackedMinutes === 0 && view) {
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
