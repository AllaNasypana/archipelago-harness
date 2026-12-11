import { goalListFilterSchema } from '../schemas/goal-list-filter-schema';
import type { BffError } from '@/types/bff-error';
import { parseListCursor } from '@/lib/utils/parse-list-cursor';
import type { GoalListFilters } from '../types';

/**
 * The query of `GET /api/goals`: the known filters and one non-empty `cursor`. An empty or repeated
 * cursor is refused, never dropped: page 1 again would duplicate rows (ADR-013).
 */
export function parseGoalListQuery(
  record: Record<string, string | string[] | undefined>,
): { ok: true; filters: GoalListFilters; cursor?: string } | { ok: false; error: BffError } {
  const parsed = parseListCursor(record);
  if (!parsed.ok) return parsed;
  return { ok: true, filters: goalListFilterSchema.parse(record), cursor: parsed.cursor };
}
