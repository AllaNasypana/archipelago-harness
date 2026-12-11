import type { BffError } from '@/types/bff-error';

const INVALID_CURSOR: BffError = {
  code: 'validation_failed',
  fieldErrors: { cursor: ['invalid_cursor'] },
};

/**
 * The `cursor` of a list query: absent, or one non-empty value. An empty or repeated cursor is
 * refused, never dropped: page 1 again would duplicate rows (ADR-013). Every other key is ignored.
 */
export function parseListCursor(
  record: Record<string, string | string[] | undefined>,
): { ok: true; cursor?: string } | { ok: false; error: BffError } {
  const { cursor } = record;
  if (cursor !== undefined && (typeof cursor !== 'string' || cursor === '')) {
    return { ok: false, error: INVALID_CURSOR };
  }
  return { ok: true, cursor };
}
