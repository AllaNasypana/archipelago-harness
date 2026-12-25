import { GOAL_REFUSAL_STATE } from '../constants';
import type { PlanGoalState } from '@/types/plan-goal-state';
import type { ConfirmPlanBody, GoalRefusal } from '../types';

function stateOf(code: unknown): PlanGoalState | undefined {
  return typeof code === 'string' && Object.hasOwn(GOAL_REFUSAL_STATE, code)
    ? GOAL_REFUSAL_STATE[code as keyof typeof GOAL_REFUSAL_STATE]
    : undefined;
}

/** The Goals a `409` named in `fieldErrors` `goals.<i>.goalId`, by the index of the sent body. */
export function goalRefusalsOf(json: unknown, sent: ConfirmPlanBody): GoalRefusal[] | null {
  if (typeof json !== 'object' || json === null) return null;
  const { fieldErrors } = json as { fieldErrors?: unknown };
  if (typeof fieldErrors !== 'object' || fieldErrors === null) return null;

  const refusals: GoalRefusal[] = [];
  for (const [key, codes] of Object.entries(fieldErrors)) {
    const index = /^goals\.(\d+)\.goalId$/.exec(key)?.[1];
    const goal = index === undefined ? undefined : sent.goals[Number(index)];
    const state = Array.isArray(codes) ? stateOf(codes[0]) : undefined;
    if (!goal || !state) return null;
    refusals.push({ goalId: goal.goalId, state });
  }
  return refusals.length > 0 ? refusals : null;
}
