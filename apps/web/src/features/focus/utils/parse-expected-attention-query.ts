import type { BffError } from '@/types/bff-error';
import { MAX_PLAN_GOALS } from '../constants';

/** The Goal IDs of the query in order, 1 to 100 of them; the api checks their shape (D-06-15). */
export function parseExpectedAttentionQuery(
  params: URLSearchParams,
): { ok: true; goalIds: string[] } | { ok: false; error: BffError } {
  const goalIds = params.getAll('goalId');
  return goalIds.length >= 1 && goalIds.length <= MAX_PLAN_GOALS
    ? { ok: true, goalIds }
    : { ok: false, error: { code: 'validation_failed' } };
}
