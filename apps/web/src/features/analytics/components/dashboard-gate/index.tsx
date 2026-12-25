import type { ReactElement } from 'react';
import { requireEligibleGoals } from '@/features/focus';
import { dashboardQuerySchema } from '../../schemas/dashboard-query-schema';
import type { DashboardGateProps, DashboardRead } from '../../types';
import { requireDashboard } from '../../utils/require-dashboard';
import { requireNextStep } from '../../utils/require-next-step';
import { weekSnapshot } from '../../utils/week-snapshot';
import { KeptContent } from '../kept-content';
import { DashboardContent } from './dashboard-content';
import { DashboardLoadError } from './dashboard-load-error';
import { DashboardReadReporter } from './dashboard-read-reporter';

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

  // A past week offers no next step, so nothing is read for it.
  const needsStep = week?.period === 'current' && !week.current;
  const step = needsStep ? await requireNextStep(locale, week.trackedMinutes > 0) : null;
  // Missing Activity depends on the week's tracked time alone, so one answer serves both versions.
  const canAddContribution =
    week?.period === 'current' &&
    Boolean(week.current?.insights.some((insight) => insight.kind === 'missing_activity')) &&
    Boolean((await requireEligibleGoals(locale))?.length);

  // Without time the next step is all there is, so an unknown one is a failed page.
  const isFailed = !week || (needsStep && week.trackedMinutes === 0 && !step);
  const read: DashboardRead = {
    // New for every answer, so a restored answer is told apart from a new one with equal values.
    id: crypto.randomUUID(),
    week: isFailed ? null : { weekStart: week.weekStart, snapshot: weekSnapshot(week) },
  };

  return (
    <>
      <DashboardReadReporter read={read} />
      <KeptContent isFailed={isFailed} weekStart={week?.weekStart}>
        {isFailed ? (
          <DashboardLoadError />
        ) : (
          <DashboardContent
            locale={locale}
            week={week}
            step={step}
            canAddContribution={canAddContribution}
          />
        )}
      </KeptContent>
    </>
  );
}
