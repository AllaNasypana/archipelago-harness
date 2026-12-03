import type { BffError } from '@/types/bff-error';
import { UPDATE_GOAL_FIELDS } from '../constants';
import { updateGoalRequestSchema } from '../schemas/update-goal-schema';
import type { UpdateGoalValues } from '../types';

/** Validates and rebuilds the request body from the five known keys only; a bad `version` has no field error. */
export function parseUpdateGoalBody(
  json: unknown,
): { ok: true; data: UpdateGoalValues & { version: number } } | { ok: false; error: BffError } {
  const result = updateGoalRequestSchema.safeParse(json);
  if (result.success) return { ok: true, data: result.data };

  const fieldErrors: Record<string, string[]> = {};
  for (const issue of result.error.issues) {
    const field = issue.path[0];
    if (typeof field !== 'string' || !(UPDATE_GOAL_FIELDS as readonly string[]).includes(field)) {
      return { ok: false, error: { code: 'validation_failed' } };
    }
    fieldErrors[field] ??= [issue.message];
  }
  return { ok: false, error: { code: 'validation_failed', fieldErrors } };
}
