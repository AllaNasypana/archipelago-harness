import type { BffError } from '@/types/bff-error';
import { CREATE_GOAL_FIELDS } from '../constants';
import { createGoalRequestSchema } from '../schemas/create-goal-schema';
import type { CreateGoalValues } from '../types';

/** Validates and rebuilds the request body from the five known keys only (AC-7). */
export function parseCreateGoalBody(
  json: unknown,
): { ok: true; data: CreateGoalValues } | { ok: false; error: BffError } {
  const result = createGoalRequestSchema.safeParse(json);
  if (result.success) return { ok: true, data: result.data };

  const fieldErrors: Record<string, string[]> = {};
  for (const issue of result.error.issues) {
    const field = issue.path[0];
    if (typeof field !== 'string' || !(CREATE_GOAL_FIELDS as readonly string[]).includes(field)) {
      return { ok: false, error: { code: 'validation_failed' } };
    }
    fieldErrors[field] ??= [issue.message];
  }
  return { ok: false, error: { code: 'validation_failed', fieldErrors } };
}
