import type { BffError } from '@/types/bff-error';
import { signInSchema } from '../schemas/sign-in-schema';
import type { SignInValues } from '../types';

const FIELDS = ['email', 'password'];

/** Validates and rebuilds the request body from `email` and `password` only (AC-7 c). */
export function parseSignInBody(
  json: unknown,
): { ok: true; data: SignInValues } | { ok: false; error: BffError } {
  const result = signInSchema.safeParse(json);
  if (result.success) return { ok: true, data: result.data };

  const fieldErrors: Record<string, string[]> = {};
  for (const issue of result.error.issues) {
    const field = issue.path[0];
    if (typeof field !== 'string' || !FIELDS.includes(field)) {
      return { ok: false, error: { code: 'validation_failed' } };
    }
    fieldErrors[field] ??= [issue.message];
  }
  return { ok: false, error: { code: 'validation_failed', fieldErrors } };
}
