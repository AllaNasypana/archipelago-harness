import { PlanGoalCell } from '@/components/ui/plan-goal-cell';
import { TotalHeaderCell } from '@/components/ui/total-header-cell';
import { cn } from '@/lib/utils/cn';
import { formatMessage, formatPercent, getMessages, type Locale } from '@/features/i18n';
import type { PlanVersion } from '@/lib/api/get-weekly-plan';
import { WEEK_TAB_TITLE_ID } from '../../constants';
import { PlanReviewLines } from './plan-review-lines';

type PlanTableProps = {
  plan: Pick<PlanVersion, 'goals' | 'totalPlannedAttention' | 'unallocated' | 'needsReviewReasons'>;
  locale: Locale;
  labelledBy?: string;
};

/** The Goals of the confirmed plan in the order given, with the total the api states. */
export function PlanTable({ plan, locale, labelledBy = WEEK_TAB_TITLE_ID }: PlanTableProps) {
  const text = getMessages(locale).focus.plan;

  return (
    <>
      <div className="card data-table-card">
        <table className="data-table" aria-labelledby={labelledBy}>
          <thead>
            <tr className="data-table-head">
              <th scope="col" className="px-2 text-left sm:px-4 md:px-2 lg:px-4">
                {text.columns.goal}
              </th>
              <th scope="col" className="w-24 px-2 text-right sm:w-44 sm:px-4">
                <span className="sm:hidden">{text.columns.plannedShort}</span>
                <span className="hidden sm:inline">{text.columns.planned}</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {plan.goals.map((goal) => (
              <tr
                key={goal.goalId}
                className={cn(
                  'group data-table-row align-top',
                  goal.causesNeedsReview && 'bg-warning-soft hover:bg-warning-soft',
                )}
              >
                <PlanGoalCell
                  goal={goal}
                  locale={locale}
                  needsReviewLabel={goal.causesNeedsReview ? text.rowNeedsReview : undefined}
                />
                <td className="numeric px-2 py-3 text-right font-medium sm:px-4">
                  {formatPercent(locale, goal.plannedAttention)}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="bg-muted">
              <TotalHeaderCell label={text.total}>
                {plan.unallocated > 0 ? (
                  <p className="data-table-figures font-normal">
                    {formatMessage(text.notAllocated, {
                      percent: formatPercent(locale, plan.unallocated),
                    })}
                  </p>
                ) : null}
              </TotalHeaderCell>
              <td className="numeric px-2 py-3 text-right font-semibold sm:px-4">
                {formatPercent(locale, plan.totalPlannedAttention)}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
      <PlanReviewLines
        reasons={plan.needsReviewReasons}
        unallocated={plan.unallocated}
        locale={locale}
      />
    </>
  );
}
