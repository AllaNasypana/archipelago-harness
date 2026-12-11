import type { GoalRead } from '@/lib/api/get-goal';
import type { GoalContributionFormData } from '../types';

/** Only display data reaches the client dialog; `null` when the Goal or today is unreadable. */
export function toGoalContributionForm(
  goal: GoalRead | null,
  today: string | null,
): GoalContributionFormData | null {
  if (!goal || today === null) return null;
  return { today, goal: { id: goal.id, name: goal.name, projectName: goal.project.name } };
}
