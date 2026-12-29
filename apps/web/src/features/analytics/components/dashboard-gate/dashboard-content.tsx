import type { ReactElement } from 'react';
import { ComparisonTable } from '@/components/ui/comparison-table';
import { NoPlanComparison } from '@/components/ui/no-plan-comparison';
import { SummaryCards } from '@/components/ui/summary-cards';
import { contributionListHref } from '@/features/contributions';
import type { Locale } from '@/features/i18n';
import type { DashboardVersion, DashboardWeek } from '@/lib/api/get-dashboard';
import type { DashboardVersionView, NextStep } from '../../types';
import { nextStepView } from '../../utils/next-step-view';
import { DashboardSections } from './dashboard-sections';
import { EmptyDashboard } from './empty-dashboard';
import { FocusGoalsSection } from './focus-goals-section';
import { InsightsSection } from './insights-section';
import { NextStepLink } from './next-step-link';
import { PastWeekNotice } from './past-week-notice';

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
  const isPast = week.period === 'previous';
  const summaryOf = (version: DashboardVersion | null) => (
    <SummaryCards
      locale={locale}
      isPast={isPast}
      trackedMinutes={trackedMinutes}
      version={version}
    />
  );
  if (!current) {
    const view = step && nextStepView(locale, step, week.weekStart);
    const summary = summaryOf(null);
    const contributionsHref = isPast
      ? contributionListHref(locale, { from: week.weekStart, to: week.weekEnd })
      : `/${locale}/contributions`;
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
        <NoPlanComparison
          locale={locale}
          isPast={isPast}
          contributionsHref={trackedMinutes > 0 ? contributionsHref : null}
          step={view ? <NextStepLink link={view.link} /> : null}
        />
      </>
    );
  }

  const viewOf = (version: DashboardVersion): DashboardVersionView => ({
    number: version.version,
    summary: summaryOf(version),
    comparison: (
      <ComparisonTable
        locale={locale}
        isPast={isPast}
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
