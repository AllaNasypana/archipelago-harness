import { TriangleAlert } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import type { Locale } from '@/features/i18n';
import type { PlanGoal } from '@/lib/api/get-weekly-plan';
import { planGoalState } from '../../utils/plan-goal-state';
import { GoalStateBadge } from '../goal-state-badge';

type PlanGoalCellProps = {
  goal: Pick<PlanGoal, 'goalId' | 'name' | 'project' | 'archived' | 'completed'>;
  locale: Locale;
  needsReviewLabel?: string;
  children?: ReactNode;
};

/** The row header of a Goal: its link, its state badge, its Project and what the caller adds. */
export function PlanGoalCell({ goal, locale, needsReviewLabel, children }: PlanGoalCellProps) {
  const state = planGoalState(goal);

  return (
    <th scope="row" className="px-4 py-3 text-left font-normal">
      <span className="data-table-tags">
        <Link href={`/${locale}/goals/${goal.goalId}`} className="link wrap-anywhere font-medium">
          {goal.name}
        </Link>
        {state ? <GoalStateBadge state={state} /> : null}
        {needsReviewLabel ? (
          <>
            <TriangleAlert aria-hidden="true" className="size-4 shrink-0 text-warning-text" />
            <span className="sr-only">{needsReviewLabel}</span>
          </>
        ) : null}
      </span>
      <p className="data-table-meta wrap-anywhere">{goal.project.name}</p>
      {children}
    </th>
  );
}
