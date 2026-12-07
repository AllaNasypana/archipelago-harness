import type { BffError } from '@/types/bff-error';
import { projectListFilterSchema } from '../schemas/project-list-filter-schema';
import type { ProjectStatusFilter } from '../types';

const INVALID_CURSOR: BffError = {
  code: 'validation_failed',
  fieldErrors: { cursor: ['invalid_cursor'] },
};

/**
 * The query of `GET /api/projects`: a known `status` and one non-empty `cursor`. An empty or
 * repeated cursor is refused, never dropped: page 1 again would duplicate rows (ADR-013).
 */
export function parseProjectListQuery(
  record: Record<string, string | string[] | undefined>,
): { ok: true; status: ProjectStatusFilter; cursor?: string } | { ok: false; error: BffError } {
  const { cursor } = record;
  if (cursor !== undefined && (typeof cursor !== 'string' || cursor === '')) {
    return { ok: false, error: INVALID_CURSOR };
  }
  return { ok: true, status: projectListFilterSchema.parse(record).status, cursor };
}
