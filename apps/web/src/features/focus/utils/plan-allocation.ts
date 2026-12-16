import { plannedAttentionSchema } from '../schemas/planned-attention-schema';
import { MAX_PLANNED_ATTENTION } from '../constants';
import type { PlanRow, PlanStatus } from '../types';

/** An empty (or blank) text is missing, not wrong (AC-1). */
export function fieldStateOf(text: string): 'empty' | 'invalid' | 'valid' {
  if (text.trim() === '') return 'empty';
  return plannedAttentionSchema.safeParse(text).success ? 'valid' : 'invalid';
}

/** The total of the valid values, the status line it asks for and whether Confirm is blocked. */
export function planAllocationOf(rows: PlanRow[]): {
  total: number;
  status: PlanStatus;
  isBlocked: boolean;
} {
  let total = 0;
  let hasMissing = false;
  for (const { plannedAttention } of rows) {
    const parsed = plannedAttentionSchema.safeParse(plannedAttention);
    if (parsed.success) total += parsed.data;
    else hasMissing = true;
  }
  const refused = rows.filter((row) => row.refusal !== null).length;

  const status = ((): PlanStatus => {
    if (rows.length === 0) return { kind: 'no_goals' };
    if (total > MAX_PLANNED_ATTENTION) return { kind: 'over', total };
    if (refused > 0) return { kind: 'refused', count: refused };
    if (hasMissing) return { kind: 'missing' };
    if (total < MAX_PLANNED_ATTENTION)
      return { kind: 'needs_review', unallocated: MAX_PLANNED_ATTENTION - total };
    return { kind: 'full' };
  })();

  const isBlocked = ['no_goals', 'over', 'refused', 'missing'].includes(status.kind);
  return { total, status, isBlocked };
}
