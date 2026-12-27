import { Info } from 'lucide-react';
import type { ReactElement } from 'react';
import { PlanGoalCell } from '@/components/ui/plan-goal-cell';
import {
  formatPercent,
  formatWholePercentagePoints,
  getMessages,
  type Locale,
} from '@/features/i18n';
import type { WeekGoalProgress } from '@/lib/api/get-week-review';
import { deviationTone } from '@/lib/utils/deviation-tone';
import { GOAL_PROGRESS_TITLE_ID } from '../../constants';

type GoalProgressSectionProps = {
  locale: Locale;
  hasPlan: boolean;
  goals: WeekGoalProgress[];
};

/** The Start, End and Change of each reviewed Goal in the week, as the api gives them. */
export function GoalProgressSection({
  locale,
  hasPlan,
  goals,
}: GoalProgressSectionProps): ReactElement {
  const { reflections, contributions, goals: goalMessages } = getMessages(locale);
  const text = reflections.week.goalProgress;

  return (
    <section className="card section-card" aria-labelledby={GOAL_PROGRESS_TITLE_ID}>
      <h2 id={GOAL_PROGRESS_TITLE_ID} className="section-title">
        {text.title}
      </h2>
      {goals.length === 0 ? (
        <p className="hint-line">
          <Info aria-hidden="true" className="line-icon" />
          {text.empty}
        </p>
      ) : (
        <>
          <p className="text-sm text-muted-foreground">
            {hasPlan ? text.description.withPlan : text.description.withoutPlan}
          </p>
          <div className="card data-table-card">
            <table className="data-table" aria-labelledby={GOAL_PROGRESS_TITLE_ID}>
              <thead>
                <tr className="data-table-head">
                  <th scope="col" className="px-2 text-left sm:px-4 md:px-2 lg:px-4">
                    {contributions.list.columns.goal}
                  </th>
                  <th scope="col" className="hidden px-4 text-right sm:table-cell md:px-2 lg:px-4">
                    {text.start}
                  </th>
                  <th scope="col" className="hidden px-4 text-right sm:table-cell md:px-2 lg:px-4">
                    {text.end}
                  </th>
                  <th scope="col" className="px-2 text-right sm:px-4 md:px-2 lg:px-4">
                    {goalMessages.details.history.columns.change}
                  </th>
                </tr>
              </thead>
              <tbody>
                {goals.map((goal) => (
                  <tr key={goal.goalId} className="group data-table-row align-top">
                    <PlanGoalCell goal={goal} locale={locale}>
                      <p className="data-table-figures group-hover:text-foreground sm:hidden">
                        <span className="sr-only">{text.start} </span>
                        {formatPercent(locale, goal.start)} <span aria-hidden="true">→</span>{' '}
                        <span className="sr-only">{text.end} </span>
                        {formatPercent(locale, goal.end)}
                      </p>
                    </PlanGoalCell>
                    <td className="numeric hidden px-4 py-3 text-right font-medium sm:table-cell md:px-2 lg:px-4">
                      {formatPercent(locale, goal.start)}
                    </td>
                    <td className="numeric hidden px-4 py-3 text-right font-medium sm:table-cell md:px-2 lg:px-4">
                      {formatPercent(locale, goal.end)}
                    </td>
                    <td className="numeric px-2 py-3 text-right font-medium whitespace-nowrap sm:px-4 md:px-2 lg:px-4">
                      <span className={deviationTone(goal.change)}>
                        {formatWholePercentagePoints(locale, goal.change)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}
