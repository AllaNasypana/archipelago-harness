import Link from 'next/link';
import { Zap } from 'lucide-react';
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
import { WEEK_TAB_TITLE_ID } from '../../constants';
import { plannedTotalOf } from '../../utils/planned-total-of';
import { ActualCell } from './actual-cell';
import { PlanGoalCell } from './plan-goal-cell';
import { RoundingInfo } from './rounding-info';
import { TotalHeaderCell } from './total-header-cell';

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

  return (
    <>
      <p className="text-sm text-muted-foreground">{formatMessage(text.description, { number })}</p>
      <div className="card data-table-card">
        <table className="data-table" aria-labelledby={WEEK_TAB_TITLE_ID}>
          <thead>
            <tr className="data-table-head">
              <th scope="col" className="px-4 text-left">
                {focus.plan.columns.goal}
              </th>
              <th scope="col" className="hidden px-4 text-right sm:table-cell">
                {formatMessage(text.plannedColumn, { number })}
              </th>
              <th scope="col" className="px-4 text-right">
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
                <td className="px-4 py-3 text-right">
                  <ActualCell locale={locale} share={goal.actual} minutes={goal.minutes} />
                </td>
              </tr>
            ))}
            <tr className="group data-table-row align-top">
              <th scope="row" className="px-4 py-3 text-left font-normal">
                <span className="data-table-tags">
                  <Zap aria-hidden="true" className="mt-0.5 size-4 text-muted-foreground" />
                  <span className="wrap-anywhere font-medium">{text.unplanned}</span>
                </span>
              </th>
              <td className="hidden px-4 py-3 text-right sm:table-cell">
                <span aria-hidden="true">—</span>
                <span className="sr-only">{text.notPlanned}</span>
              </td>
              <td className="px-4 py-3 text-right">
                <ActualCell
                  locale={locale}
                  share={version.unplanned}
                  minutes={version.unplannedMinutes}
                />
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
              <td className="px-4 py-3 text-right">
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
