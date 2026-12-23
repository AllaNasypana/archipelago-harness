'use client';

import { GoalStatusBadge } from '@/components/ui/goal-status-badge';
import { useI18n } from '@/features/i18n';
import type { PlanGoalState } from '@/types/plan-goal-state';

/** The state of an inactive Goal of the plan (AC-3). */
export function GoalStateBadge({ state }: { state: PlanGoalState }) {
  const { messages } = useI18n();

  if (state === 'completed') return <GoalStatusBadge status="completed" />;
  return (
    <span className="badge badge-neutral">
      {state === 'archived'
        ? messages.goals.details.archived
        : messages.contributions.list.restriction.projectArchived}
    </span>
  );
}
