import Link from 'next/link';
import { ActualCell } from '@/components/ui/actual-cell';
import { PlanGoalCell } from '@/components/ui/plan-goal-cell';
import { ProgressBar } from '@/components/ui/progress-bar';
import { RoundingInfo } from '@/components/ui/rounding-info';
import { TotalHeaderCell } from '@/components/ui/total-header-cell';
import { UnplannedHeaderCell } from '@/components/ui/unplanned-header-cell';
import {
  formatDuration,
  formatInteger,
  formatMessage,
  formatPercent,
  formatShare,
  getMessages,
  type Locale,
} from '@/features/i18n';
import type { VersionAttention } from '@/lib/api/get-week-attention';
import { cn } from '@/lib/utils/cn';
import { plannedTotalOf } from '@/lib/utils/planned-total-of';
import { WEEK_TAB_TITLE_ID } from '../../constants';

type ComparisonTableProps = { locale: Locale; version: VersionAttention; trackedMinutes: number };

/** One version's Planned beside Actual per Goal, the Unplanned Attention row and the Total. */
export function ComparisonTable({ locale, version, trackedMinutes }: ComparisonTableProps) {
  const { focus } = getMessages(locale);
  const text = focus.comparison;
  const number = formatInteger(locale, version.version);
  const plannedLine = (percent: number, className?: string) => (
    <p className={cn('data-table-figures sm:hidden', className)}>
      {formatMessage(text.plannedLine, { percent: formatPercent(locale, percent) })}
    </p>
  );
  const total = plannedTotalOf(version.goals);
  const actualCell = (share: number | null, minutes: number) => (
    <ActualCell locale={locale} share={share ?? 0} minutes={minutes}>
      <ProgressBar value={share ?? 0} size="sm" className="hidden md:block" />
    </ActualCell>
  );

  return (
    <>
      <p className="text-sm text-muted-foreground">{formatMessage(text.description, { number })}</p>
      <div className="card data-table-card">
        <table className="data-table" aria-labelledby={WEEK_TAB_TITLE_ID}>
          <thead>
            <tr className="data-table-head">
              <th scope="col" className="px-2 text-left sm:px-4 md:px-2 lg:px-4">
                {focus.plan.columns.goal}
              </th>
              <th scope="col" className="hidden px-4 text-right sm:table-cell">
                {formatMessage(text.plannedColumn, { number })}
              </th>
              <th scope="col" className="px-2 text-right sm:px-4">
                {text.actualColumn}
              </th>
            </tr>
          </thead>
          <tbody>
            {version.goals.map((goal) => (
              <tr key={goal.goalId} className="group data-table-row align-top">
                <PlanGoalCell goal={goal} locale={locale}>
                  {plannedLine(goal.plannedAttention)}
                </PlanGoalCell>
                <td className="numeric hidden px-4 py-3 text-right font-medium sm:table-cell">
                  {formatPercent(locale, goal.plannedAttention)}
                </td>
                <td className="px-2 py-3 text-right sm:px-4">
                  {actualCell(goal.actual, goal.minutes)}
                </td>
              </tr>
            ))}
            <tr className="group data-table-row align-top">
              <UnplannedHeaderCell label={text.unplanned} />
              <td className="hidden px-4 py-3 text-right sm:table-cell">
                <span aria-hidden="true">—</span>
                <span className="sr-only">{text.notPlanned}</span>
              </td>
              <td className="px-2 py-3 text-right sm:px-4">
                {actualCell(version.unplanned, version.unplannedMinutes)}
                {version.unplannedGoals.length > 0 ? (
                  <ul className="data-table-figures mt-2 flex flex-col gap-1 text-right">
                    {version.unplannedGoals.map((goal) => (
                      <li key={goal.goalId}>
                        <Link
                          href={`/${locale}/goals/${goal.goalId}`}
                          className="link wrap-anywhere"
                        >
                          {goal.name}
                        </Link>{' '}
                        <span className="numeric">
                          {formatShare(locale, goal.actual ?? 0)} ·{' '}
                          {formatDuration(locale, goal.minutes)}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="data-table-figures">{text.allPlanned}</p>
                )}
              </td>
            </tr>
          </tbody>
          <tfoot>
            <tr className="bg-muted">
              <TotalHeaderCell label={focus.plan.total}>
                {plannedLine(total, 'font-normal')}
              </TotalHeaderCell>
              <td className="numeric hidden px-4 py-3 text-right font-semibold sm:table-cell">
                {formatPercent(locale, total)}
              </td>
              <td className="px-2 py-3 text-right sm:px-4">
                <span className="inline-flex items-center justify-end gap-1">
                  <span className="numeric font-semibold">{formatShare(locale, 100)}</span>
                  <RoundingInfo />
                </span>
                <p className="data-table-figures">{formatDuration(locale, trackedMinutes)}</p>
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </>
  );
}
