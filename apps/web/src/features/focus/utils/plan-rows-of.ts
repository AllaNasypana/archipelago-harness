import type { PlanGoal } from '@/lib/api/get-weekly-plan';
import type { PlanRow } from '../types';
import { planGoalState } from '@/lib/utils/plan-goal-state';

/** The rows of the edit form: the Goals of the opened version, in plan order (AC-1, AC-4). */
export function planRowsOf(goals: PlanGoal[]): PlanRow[] {
  return goals.map((goal) => ({
    goalId: goal.goalId,
    name: goal.name,
    projectName: goal.project.name,
    plannedAttention: String(goal.plannedAttention),
    refusal: null,
    retained: planGoalState(goal),
  }));
}
