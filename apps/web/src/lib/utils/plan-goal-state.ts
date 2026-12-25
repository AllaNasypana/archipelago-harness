import type { PlanGoal } from '@/lib/api/get-weekly-plan';
import type { PlanGoalState } from '@/types/plan-goal-state';

/** The one state a plan row shows, the first of Project archived, Archived, Completed (AC-3). */
export function planGoalState({
  project,
  archived,
  completed,
}: Pick<PlanGoal, 'project' | 'archived' | 'completed'>): PlanGoalState | null {
  if (project.archived) return 'project-archived';
  if (archived) return 'archived';
  return completed ? 'completed' : null;
}
