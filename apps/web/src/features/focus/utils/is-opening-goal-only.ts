import type { PlanRow } from '../types';

/** The wizard's untouched form: its one opening Goal with the field still empty. */
export function isOpeningGoalOnly(rows: PlanRow[], goalId: string): boolean {
  return rows.length === 1 && rows[0].goalId === goalId && rows[0].plannedAttention === '';
}
