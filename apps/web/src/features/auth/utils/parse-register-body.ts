import type { BffError } from '@/types/bff-error';
import { registerRequestSchema } from '../schemas/register-schema';
import { REGISTER_FIELDS } from '../constants';
import type { RegisterRequest } from '../types';

/** Validates and rebuilds the request body from the seven known keys only (AC-2, AC-4). */
export function parseRegisterBody(
  json: unknown,
): { ok: true; data: RegisterRequest } | { ok: false; error: BffError } {
  const result = registerRequestSchema.safeParse(json);
  if (result.success) return { ok: true, data: result.data };

  const fieldErrors: Record<string, string[]> = {};
  for (const issue of result.error.issues) {
    const field = issue.path[0];
    if (typeof field !== 'string' || !(REGISTER_FIELDS as readonly string[]).includes(field)) {
      return { ok: false, error: { code: 'validation_failed' } };
    }
    fieldErrors[field] ??= [issue.message];
  }
  return { ok: false, error: { code: 'validation_failed', fieldErrors } };
}
