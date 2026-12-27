import Link from 'next/link';
import type { ReactElement } from 'react';
import { ActualCell } from '@/components/ui/actual-cell';
import { COMPARISON_TITLE_ID } from '@/components/ui/comparison-section';
import { NoValue } from '@/components/ui/no-value';
import { NeedsReviewBadge } from '@/components/ui/needs-review-badge';
import { PlanGoalCell } from '@/components/ui/plan-goal-cell';
import { RoundingInfo } from '@/components/ui/rounding-info';
import { TotalHeaderCell } from '@/components/ui/total-header-cell';
import { UnplannedHeaderCell } from '@/components/ui/unplanned-header-cell';
import {
  formatDuration,
  formatMessage,
  formatPercent,
  formatPercentagePoints,
  formatShare,
  getMessages,
  type Locale,
} from '@/features/i18n';
import type { ComparedVersion } from '@/lib/api/version-attention';
import { cn } from '@/lib/utils/cn';
import { deviationTone } from '@/lib/utils/deviation-tone';
import { plannedTotalOf } from '@/lib/utils/planned-total-of';

type ComparisonTableProps = {
  locale: Locale;
  /** A week that ended: its texts say "that week". */
  isPast: boolean;
  version: ComparedVersion;
  trackedMinutes: number;
};

/** One version's Planned, Actual and Δ per Goal, the Unplanned Attention row and the Total. */
export function ComparisonTable({
  locale,
  isPast,
  version,
  trackedMinutes,
}: ComparisonTableProps): ReactElement {
  const { dashboard, focus } = getMessages(locale);
  const text = dashboard.comparison;
  const shared = focus.comparison;
  const noActual = dashboard.summary.noActual;
  const hasTime = trackedMinutes > 0;
  const total = plannedTotalOf(version.goals);
  const tense = isPast ? 'previous' : 'current';
  const mutedNoActual = (
    <span className="text-muted-foreground group-hover:text-foreground">
      <NoValue label={noActual} />
    </span>
  );
  const plannedLine = (percent: number) =>
    formatMessage(shared.plannedLine, { percent: formatPercent(locale, percent) });

  return (
    <>
      <p className="text-sm text-muted-foreground">
        {hasTime ? text.description[tense] : text.noTime[tense]}
      </p>
      <div className="card data-table-card">
        <table className="data-table" aria-labelledby={COMPARISON_TITLE_ID}>
          <thead>
            <tr className="data-table-head">
              <th scope="col" className="px-2 text-left sm:px-4 md:px-2 lg:px-4">
                {focus.plan.columns.goal}
              </th>
              <th scope="col" className="hidden px-4 text-right sm:table-cell md:px-2 lg:px-4">
                {focus.plan.form.planned}
              </th>
              <th scope="col" className="px-2 text-right sm:px-4 md:px-2 lg:px-4">
                {shared.actualColumn}
              </th>
              <th scope="col" className="hidden px-4 text-right sm:table-cell md:px-2 lg:px-4">
                <abbr title={text.deviation} className="no-underline">
                  Δ
                </abbr>
              </th>
            </tr>
          </thead>
          <tbody>
            {version.goals.map((goal) => (
              <tr key={goal.goalId} className="group data-table-row align-top">
                <PlanGoalCell goal={goal} locale={locale}>
                  <p className="data-table-figures group-hover:text-foreground sm:hidden">
                    {plannedLine(goal.plannedAttention)}
                    {goal.deviation === null ? null : (
                      <>
                        {' · '}
                        <span
                          className={cn(
                            'font-medium whitespace-nowrap',
                            deviationTone(goal.deviation),
                          )}
                        >
                          Δ {formatPercentagePoints(locale, goal.deviation)}
                        </span>
                      </>
                    )}
                  </p>
                </PlanGoalCell>
                <td className="numeric hidden px-4 py-3 text-right font-medium sm:table-cell md:px-2 lg:px-4">
                  {formatPercent(locale, goal.plannedAttention)}
                </td>
                <td className="px-2 py-3 text-right whitespace-nowrap sm:px-4 md:px-2 lg:px-4">
                  {goal.actual === null ? (
                    mutedNoActual
                  ) : (
                    <ActualCell locale={locale} share={goal.actual} minutes={goal.minutes} />
                  )}
                </td>
                <td className="numeric hidden px-4 py-3 text-right font-medium whitespace-nowrap sm:table-cell md:px-2 lg:px-4">
                  {goal.deviation === null ? (
                    mutedNoActual
                  ) : (
                    <span className={deviationTone(goal.deviation)}>
                      {formatPercentagePoints(locale, goal.deviation)}
                    </span>
                  )}
                </td>
              </tr>
            ))}
            <tr className="group data-table-row align-top">
              <UnplannedHeaderCell label={shared.unplanned}>
                {!hasTime ? null : version.unplannedGoals.length > 0 ? (
                  <ul className="mt-1 flex flex-col gap-1">
                    {version.unplannedGoals.map((goal) => (
                      <li key={goal.goalId} className="data-table-meta">
                        <Link href={`/${locale}/goals/${goal.goalId}`} className="link">
                          {goal.name}
                        </Link>{' '}
                        <span className="numeric whitespace-nowrap">
                          {formatShare(locale, goal.actual ?? 0)} ·{' '}
                          {formatDuration(locale, goal.minutes)}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="data-table-meta">{shared.allPlanned}</p>
                )}
              </UnplannedHeaderCell>
              <td className="hidden px-4 py-3 text-right text-muted-foreground group-hover:text-foreground sm:table-cell md:px-2 lg:px-4">
                <NoValue label={shared.notPlanned} />
              </td>
              <td className="px-2 py-3 text-right whitespace-nowrap sm:px-4 md:px-2 lg:px-4">
                {version.unplanned === null ? (
                  mutedNoActual
                ) : (
                  <ActualCell
                    locale={locale}
                    share={version.unplanned}
                    minutes={version.unplannedMinutes}
                  />
                )}
              </td>
              <td className="hidden px-4 py-3 text-right text-muted-foreground group-hover:text-foreground sm:table-cell md:px-2 lg:px-4">
                <NoValue label={text.notCompared} />
              </td>
            </tr>
          </tbody>
          <tfoot>
            <tr className="bg-muted align-middle">
              <TotalHeaderCell
                label={
                  <span className="data-table-tags">
                    {focus.plan.total}
                    {total < 100 ? <NeedsReviewBadge label={focus.plan.needsReview} /> : null}
                  </span>
                }
              >
                <p className="data-table-figures font-normal text-foreground sm:hidden">
                  {plannedLine(total)}
                </p>
              </TotalHeaderCell>
              <td className="numeric hidden px-4 py-3 text-right font-semibold sm:table-cell md:px-2 lg:px-4">
                {formatPercent(locale, total)}
              </td>
              <td className="px-2 py-3 text-right whitespace-nowrap sm:px-4 md:px-2 lg:px-4">
                {hasTime ? (
                  <>
                    <span className="inline-flex items-center sm:gap-1">
                      <RoundingInfo />
                      <span className="numeric font-semibold">{formatShare(locale, 100)}</span>
                    </span>
                    <p className="data-table-figures whitespace-normal text-foreground sm:whitespace-nowrap">
                      {formatDuration(locale, trackedMinutes)}
                    </p>
                  </>
                ) : (
                  <NoValue label={noActual} />
                )}
              </td>
              <td className="hidden px-4 py-3 text-right sm:table-cell md:px-2 lg:px-4">
                {hasTime ? null : <NoValue label={noActual} />}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </>
  );
}
