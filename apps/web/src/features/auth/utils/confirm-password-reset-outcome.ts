import type { ConfirmPasswordResetFailure, ConfirmPasswordResetFieldErrors } from '../types';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isCodes(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((code) => typeof code === 'string');
}

/** Maps a BFF answer by its `code`, never by status (ADR-008). */
export function toConfirmPasswordResetFailure(body: unknown): ConfirmPasswordResetFailure {
  if (!isRecord(body)) return { kind: 'unexpected' };
  switch (body.code) {
    case 'password_reset_link_expired':
      return { kind: 'link_expired' };
    case 'password_reset_link_invalid':
      return { kind: 'link_invalid' };
    case 'validation_failed': {
      if (!isRecord(body.fieldErrors)) return { kind: 'unexpected' };
      const { password, passwordConfirmation } = body.fieldErrors;
      const fieldErrors: ConfirmPasswordResetFieldErrors = {};
      if (isCodes(password)) fieldErrors.password = password;
      if (isCodes(passwordConfirmation)) fieldErrors.passwordConfirmation = passwordConfirmation;
      return Object.keys(fieldErrors).length > 0
        ? { kind: 'field_errors', fieldErrors }
        : { kind: 'unexpected' };
    }
    default:
      return { kind: 'unexpected' };
  }
}
