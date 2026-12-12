import type { BffError } from '@/types/bff-error';
import { updateGoalProgressRequestSchema } from '../schemas/update-goal-progress-schema';

/** Rebuilds the body from the three known keys; a failure has no field errors (C1). */
export function parseUpdateGoalProgressBody(
  json: unknown,
):
  | { ok: true; data: { progress: number; note: string | null; version: number } }
  | { ok: false; error: BffError } {
  const result = updateGoalProgressRequestSchema.safeParse(json);
  return result.success
    ? { ok: true, data: result.data }
    : { ok: false, error: { code: 'validation_failed' } };
}
