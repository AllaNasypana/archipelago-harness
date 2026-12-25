import type { CarriedPlan } from '../types';
import { planGoalState } from '@/lib/utils/plan-goal-state';

/** Whether two reads of the carried plan draw the same draft: `weekEnd` follows `weekStart`. */
export function carriedEqual(a: CarriedPlan, b: CarriedPlan): boolean {
  return (
    a.weekStart === b.weekStart &&
    a.version === b.version &&
    a.goals.length === b.goals.length &&
    a.goals.every((goal, index) => {
      const other = b.goals[index]!;
      return (
        goal.goalId === other.goalId &&
        goal.name === other.name &&
        goal.project.name === other.project.name &&
        goal.plannedAttention === other.plannedAttention &&
        planGoalState(goal) === planGoalState(other)
      );
    })
  );
}
