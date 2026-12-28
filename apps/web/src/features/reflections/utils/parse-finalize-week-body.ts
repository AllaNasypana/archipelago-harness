import type { BffError } from '@/types/bff-error';
import { finalizeWeekBodySchema } from '../schemas/finalize-week-body-schema';
import type { FinalizeWeekBody } from '../types';

/** Rebuilds the body from the known keys; a failure has no field errors. */
export function parseFinalizeWeekBody(
  json: unknown,
): { ok: true; data: FinalizeWeekBody } | { ok: false; error: BffError } {
  const result = finalizeWeekBodySchema.safeParse(json);
  return result.success
    ? { ok: true, data: result.data }
    : { ok: false, error: { code: 'validation_failed' } };
}
