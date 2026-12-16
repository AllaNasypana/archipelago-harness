import type { BffError } from '@/types/bff-error';
import { savePlanBodySchema } from '../schemas/save-plan-body-schema';
import type { SavePlanBody } from '../types';

/** Rebuilds the body from the known keys; a failure has no field errors. */
export function parseSavePlanBody(
  json: unknown,
): { ok: true; data: SavePlanBody } | { ok: false; error: BffError } {
  const result = savePlanBodySchema.safeParse(json);
  return result.success
    ? { ok: true, data: result.data }
    : { ok: false, error: { code: 'validation_failed' } };
}
