import type { PlanGoal } from '@/lib/api/get-weekly-plan';
import type { PlanRow } from '../types';
import { planGoalState } from '@/lib/utils/plan-goal-state';

/** The rows of a carried plan: its order and values, an inactive Goal flagged (AC-1, AC-2). */
export function carriedRowsOf(goals: PlanGoal[]): PlanRow[] {
  return goals.map((goal) => ({
    goalId: goal.goalId,
    name: goal.name,
    projectName: goal.project.name,
    plannedAttention: String(goal.plannedAttention),
    refusal: planGoalState(goal),
  }));
}
