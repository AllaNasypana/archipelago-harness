import { confirmPasswordResetBodySchema } from '../schemas/confirm-password-reset-schema';
import type { ConfirmPasswordResetParse } from '../types';

const FIELDS = ['password', 'passwordConfirmation'];

function isPlainObject(value: unknown): boolean {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Validates and rebuilds the request body from `token`, `password` and `passwordConfirmation` only.
 * A bad token wins over bad passwords: the link is unusable whatever the passwords are (AC-6).
 */
export function parseConfirmPasswordResetBody(json: unknown): ConfirmPasswordResetParse {
  if (!isPlainObject(json))
    return { ok: false, kind: 'validation_failed', error: { code: 'validation_failed' } };

  const result = confirmPasswordResetBodySchema.safeParse(json);
  if (result.success) {
    const { token, password, passwordConfirmation } = result.data;
    return { ok: true, data: { token, password, passwordConfirmation } };
  }

  const paths = result.error.issues.map((issue) => issue.path[0]);
  if (paths.includes('token')) return { ok: false, kind: 'link_invalid' };

  const fieldErrors: Record<string, string[]> = {};
  for (const issue of result.error.issues) {
    const field = issue.path[0];
    if (typeof field !== 'string' || !FIELDS.includes(field)) {
      return { ok: false, kind: 'validation_failed', error: { code: 'validation_failed' } };
    }
    fieldErrors[field] ??= [issue.message];
  }
  return {
    ok: false,
    kind: 'validation_failed',
    error: { code: 'validation_failed', fieldErrors },
  };
}
