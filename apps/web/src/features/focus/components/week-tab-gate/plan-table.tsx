import Link from 'next/link';
import { formatMessage, formatPercent, getMessages, type Locale } from '@/features/i18n';
import type { PlanVersion } from '@/lib/api/get-weekly-plan';
import { WEEK_TAB_TITLE_ID } from '../../constants';
import { planGoalState } from '../../utils/plan-goal-state';
import { GoalStateBadge } from './goal-state-badge';

type PlanTableProps = {
  plan: Pick<PlanVersion, 'goals' | 'totalPlannedAttention' | 'unallocated' | 'needsReview'>;
  locale: Locale;
  labelledBy?: string;
  isSnapshot?: boolean;
};

/** The Goals of the confirmed plan in the order given, with the total the api states. */
export function PlanTable({
  plan,
  locale,
  labelledBy = WEEK_TAB_TITLE_ID,
  isSnapshot = false,
}: PlanTableProps) {
  const text = getMessages(locale).focus.plan;
  const hasUnallocated = isSnapshot ? plan.unallocated > 0 : plan.needsReview;

  return (
    <div className="card data-table-card">
      <table className="data-table" aria-labelledby={labelledBy}>
        <thead>
          <tr className="data-table-head">
            <th scope="col" className="px-4 text-left">
              {text.columns.goal}
            </th>
            <th scope="col" className="w-24 px-4 text-right sm:w-44">
              <span className="sm:hidden">{text.columns.plannedShort}</span>
              <span className="hidden sm:inline">{text.columns.planned}</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {plan.goals.map((goal) => {
            const state = planGoalState(goal);
            return (
              <tr key={goal.goalId} className="group data-table-row align-top">
                <th scope="row" className="px-4 py-3 text-left font-normal">
                  <span className="data-table-tags">
                    <Link
                      href={`/${locale}/goals/${goal.goalId}`}
                      className="link wrap-anywhere font-medium"
                    >
                      {goal.name}
                    </Link>
                    {state ? <GoalStateBadge state={state} /> : null}
                  </span>
                  <p className="data-table-meta wrap-anywhere">{goal.project.name}</p>
                </th>
                <td className="numeric px-4 py-3 text-right font-medium">
                  {formatPercent(locale, goal.plannedAttention)}
                </td>
              </tr>
            );
          })}
        </tbody>
        <tfoot>
          <tr className="bg-muted">
            <th scope="row" className="px-4 py-3 text-left font-semibold">
              {text.total}
              {hasUnallocated ? (
                <p className="data-table-figures font-normal">
                  {formatMessage(text.notAllocated, {
                    percent: formatPercent(locale, plan.unallocated),
                  })}
                </p>
              ) : null}
            </th>
            <td className="numeric px-4 py-3 text-right font-semibold">
              {formatPercent(locale, plan.totalPlannedAttention)}
            </td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}
