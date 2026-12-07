import { goalListFilterSchema } from '../schemas/goal-list-filter-schema';
import type { BffError } from '@/types/bff-error';
import type { GoalListFilters } from '../types';

const INVALID_CURSOR: BffError = {
  code: 'validation_failed',
  fieldErrors: { cursor: ['invalid_cursor'] },
};

/**
 * The query of `GET /api/goals`: the known filters and one non-empty `cursor`. An empty or repeated
 * cursor is refused, never dropped: page 1 again would duplicate rows (ADR-013).
 */
export function parseGoalListQuery(
  record: Record<string, string | string[] | undefined>,
): { ok: true; filters: GoalListFilters; cursor?: string } | { ok: false; error: BffError } {
  const { cursor } = record;
  if (cursor !== undefined && (typeof cursor !== 'string' || cursor === '')) {
    return { ok: false, error: INVALID_CURSOR };
  }
  return { ok: true, filters: goalListFilterSchema.parse(record), cursor };
}
