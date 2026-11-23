import type { BffError } from '@/types/bff-error';
import { passwordResetBodySchema } from '../schemas/forgot-password-schema';
import type { PasswordResetBody } from '../types';

const FIELDS = ['email'];

/** Validates and rebuilds the request body from `email` and `locale` only (AC-7). */
export function parsePasswordResetBody(
  json: unknown,
): { ok: true; data: PasswordResetBody } | { ok: false; error: BffError } {
  const result = passwordResetBodySchema.safeParse(json);
  if (result.success) {
    const { email, locale } = result.data;
    return { ok: true, data: { email, locale } };
  }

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
