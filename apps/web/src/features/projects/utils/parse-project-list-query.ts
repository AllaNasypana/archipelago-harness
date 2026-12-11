import type { BffError } from '@/types/bff-error';
import { parseListCursor } from '@/lib/utils/parse-list-cursor';
import { projectListFilterSchema } from '../schemas/project-list-filter-schema';
import type { ProjectStatusFilter } from '../types';

/**
 * The query of `GET /api/projects`: a known `status` and one non-empty `cursor`. An empty or
 * repeated cursor is refused, never dropped: page 1 again would duplicate rows (ADR-013).
 */
export function parseProjectListQuery(
  record: Record<string, string | string[] | undefined>,
): { ok: true; status: ProjectStatusFilter; cursor?: string } | { ok: false; error: BffError } {
  const parsed = parseListCursor(record);
  if (!parsed.ok) return parsed;
  return { ok: true, status: projectListFilterSchema.parse(record).status, cursor: parsed.cursor };
}
