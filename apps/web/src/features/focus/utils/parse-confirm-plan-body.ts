import type { BffError } from '@/types/bff-error';
import { confirmPlanBodySchema } from '../schemas/confirm-plan-body-schema';
import type { ConfirmPlanBody } from '../types';

/** Rebuilds the body from the known keys; a failure has no field errors. */
export function parseConfirmPlanBody(
  json: unknown,
): { ok: true; data: ConfirmPlanBody } | { ok: false; error: BffError } {
  const result = confirmPlanBodySchema.safeParse(json);
  return result.success
    ? { ok: true, data: result.data }
    : { ok: false, error: { code: 'validation_failed' } };
}
