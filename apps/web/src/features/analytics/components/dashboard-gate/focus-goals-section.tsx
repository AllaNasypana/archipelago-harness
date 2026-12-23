import Link from 'next/link';
import type { ReactElement } from 'react';
import { GoalStateBadge } from '@/components/ui/goal-state-badge';
import { PriorityBadge } from '@/components/ui/priority-badge';
import { ProgressBar } from '@/components/ui/progress-bar';
import {
  formatDuration,
  formatInteger,
  formatMessage,
  formatPercent,
  getMessages,
  type Locale,
} from '@/features/i18n';
import type { DashboardVersion } from '@/lib/api/get-dashboard';
import { planGoalState } from '@/lib/utils/plan-goal-state';
import { FOCUS_GOALS_TITLE_ID } from '../../constants';
import type { DashboardPeriod } from '../../types';

type FocusGoalsSectionProps = {
  locale: Locale;
  period: DashboardPeriod;
  version: DashboardVersion;
};

/** One version's Goals with their priority, recorded time and manual progress. */
export function FocusGoalsSection({
  locale,
  period,
  version,
}: FocusGoalsSectionProps): ReactElement {
  const { dashboard, contributions, goals } = getMessages(locale);
  const text = dashboard.focusGoals;
  const columns = goals.list.columns;
  const weekTime = text.weekTime[period];
  const timeLine = (label: string, minutes: number) =>
    formatMessage(text.timeLine, { label, duration: formatDuration(locale, minutes) });

  return (
    <section className="card section-card" aria-labelledby={FOCUS_GOALS_TITLE_ID}>
      <h2 id={FOCUS_GOALS_TITLE_ID} className="section-title">
        {text.title}{' '}
        <span className="numeric text-sm font-normal text-muted-foreground">
          {formatMessage(text.version, { version: formatInteger(locale, version.version) })}
        </span>
      </h2>
      <p className="text-sm text-muted-foreground">{text.description[period]}</p>
      <div className="card data-table-card">
        <table className="data-table" aria-labelledby={FOCUS_GOALS_TITLE_ID}>
          <thead>
            <tr className="data-table-head">
              <th scope="col" className="px-2 text-left sm:px-4 md:px-2 lg:px-4">
                {contributions.list.columns.goal}
              </th>
              <th scope="col" className="hidden px-4 text-left xl:table-cell">
                {columns.project}
              </th>
              <th scope="col" className="hidden px-4 text-left lg:table-cell">
                {columns.priority}
              </th>
              <th scope="col" className="hidden px-4 text-right sm:table-cell md:px-2 lg:px-4">
                {weekTime}
              </th>
              <th scope="col" className="hidden px-4 text-right sm:table-cell md:px-2 lg:px-4">
                {text.allTime}
              </th>
              <th scope="col" className="px-2 text-right sm:px-4 md:px-2 lg:px-4">
                {columns.progress}
              </th>
            </tr>
          </thead>
          <tbody>
            {version.goals.map((goal) => {
              const state = planGoalState(goal);
              return (
                <tr key={goal.goalId} className="group data-table-row align-top">
                  <th
                    scope="row"
                    className="px-2 py-3 text-left font-normal sm:px-4 md:px-2 lg:px-4"
                  >
                    <span className="data-table-tags">
                      <Link
                        href={`/${locale}/goals/${goal.goalId}`}
                        className="link font-medium wrap-anywhere"
                      >
                        {goal.name}
                      </Link>
                      {state ? <GoalStateBadge state={state} /> : null}
                    </span>
                    <p className="data-table-meta data-table-tags xl:hidden">
                      <span className="lg:hidden">
                        <PriorityBadge priority={goal.priority} />
                      </span>
                      <span>{goal.project.name}</span>
                    </p>
                    <p className="data-table-figures group-hover:text-foreground sm:hidden">
                      {timeLine(weekTime, goal.minutes)}
                    </p>
                    <p className="data-table-figures group-hover:text-foreground sm:hidden">
                      {timeLine(text.allTime, goal.allTimeMinutes)}
                    </p>
                  </th>
                  <td className="hidden px-4 py-3 wrap-anywhere xl:table-cell">
                    {goal.project.name}
                  </td>
                  <td className="hidden px-4 py-3 lg:table-cell">
                    <PriorityBadge priority={goal.priority} />
                  </td>
                  <td className="numeric hidden px-4 py-3 text-right whitespace-nowrap sm:table-cell md:px-2 lg:px-4">
                    {formatDuration(locale, goal.minutes)}
                  </td>
                  <td className="numeric hidden px-4 py-3 text-right whitespace-nowrap sm:table-cell md:px-2 lg:px-4">
                    {formatDuration(locale, goal.allTimeMinutes)}
                  </td>
                  <td className="px-2 py-3 whitespace-nowrap sm:px-4 md:px-2 lg:px-4">
                    <span className="flex items-center justify-end gap-2">
                      <ProgressBar value={goal.progress} size="sm" className="hidden lg:block" />
                      <span className="numeric w-10 text-right">
                        {formatPercent(locale, goal.progress)}
                      </span>
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
