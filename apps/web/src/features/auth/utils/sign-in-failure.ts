import type { Messages } from '@/features/i18n';
import type { SignInFailure } from '../types';
import { parseRetryAfter } from './parse-retry-after';

type FieldErrors = Extract<SignInFailure, { kind: 'validation_failed' }>['fieldErrors'];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isCodes(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((code) => typeof code === 'string');
}

function fieldErrorsOf(body: Record<string, unknown>): FieldErrors | null {
  const { fieldErrors } = body;
  if (!isRecord(fieldErrors)) return null;
  const result: FieldErrors = {};
  if (isCodes(fieldErrors.email)) result.email = fieldErrors.email;
  if (isCodes(fieldErrors.password)) result.password = fieldErrors.password;
  return Object.keys(result).length > 0 ? result : null;
}

/** Maps a BFF answer by its `code`, never by status: a `401` here is not "session ended" (ADR-008). */
export function toSignInFailure(
  _status: number,
  body: unknown,
  retryAfter: string | null,
): SignInFailure {
  if (!isRecord(body)) return { kind: 'unexpected' };
  switch (body.code) {
    case 'invalid_credentials':
      return { kind: 'invalid_credentials' };
    case 'rate_limited':
      return { kind: 'rate_limited', seconds: parseRetryAfter(retryAfter) };
    case 'validation_failed': {
      const fieldErrors = fieldErrorsOf(body);
      return fieldErrors ? { kind: 'validation_failed', fieldErrors } : { kind: 'unexpected' };
    }
    default:
      return { kind: 'unexpected' };
  }
}

/** The text of an api or client error code; an unknown code reads as `unexpected`. */
export function errorText(messages: Messages, code: string): string {
  const texts: Record<string, string> = messages.errors;
  return texts[code] ?? messages.errors.unexpected;
}
