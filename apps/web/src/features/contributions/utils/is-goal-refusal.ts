import { GOAL_REFUSAL_CODES } from '../constants';

/** Whether an error code says the chosen Goal can no longer receive a Contribution (C2). */
export function isGoalRefusal(code: string): boolean {
  return (GOAL_REFUSAL_CODES as readonly string[]).includes(code);
}
