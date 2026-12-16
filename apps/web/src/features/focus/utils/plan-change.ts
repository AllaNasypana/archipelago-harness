import type { PlanGoal } from '@/lib/api/get-weekly-plan';
import { plannedAttentionSchema } from '../schemas/planned-attention-schema';
import type { PlanChange, PlanRow } from '../types';

/**
 * What the draft differs in from the opened version: Goals or numbers (substantive), only the
 * order, or nothing (AC-1 to AC-3). The api's own comparison stays authoritative.
 */
export function planChangeOf(opened: PlanGoal[], rows: PlanRow[]): PlanChange {
  const isSameSet =
    opened.length === rows.length &&
    rows.every((row) => opened.some((goal) => goal.goalId === row.goalId));
  const isSameValues =
    isSameSet &&
    rows.every((row) => {
      const parsed = plannedAttentionSchema.safeParse(row.plannedAttention);
      return (
        parsed.success &&
        parsed.data === opened.find((goal) => goal.goalId === row.goalId)?.plannedAttention
      );
    });
  if (!isSameValues) return 'substantive';
  return rows.every((row, index) => row.goalId === opened[index]?.goalId)
    ? 'unchanged'
    : 'order_only';
}
