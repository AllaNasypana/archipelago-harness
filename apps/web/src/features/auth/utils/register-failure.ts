import { REGISTER_FIELDS } from '../constants';
import type { RegisterFailure, RegisterFieldErrors } from '../types';
import { parseRetryAfter } from './parse-retry-after';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isCodes(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((code) => typeof code === 'string');
}

function fieldErrorsOf(body: Record<string, unknown>): RegisterFieldErrors | null {
  const { fieldErrors } = body;
  if (!isRecord(fieldErrors)) return null;
  const result: RegisterFieldErrors = {};
  for (const field of REGISTER_FIELDS) {
    const codes = fieldErrors[field];
    if (isCodes(codes)) result[field] = codes;
  }
  return Object.keys(result).length > 0 ? result : null;
}

/** Maps a BFF answer by its `code`, never by status (ADR-008). */
export function toRegisterFailure(body: unknown, retryAfter: string | null): RegisterFailure {
  if (!isRecord(body)) return { kind: 'unexpected' };
  switch (body.code) {
    case 'validation_failed':
    case 'email_already_registered': {
      const fieldErrors = fieldErrorsOf(body);
      return fieldErrors ? { kind: 'field_errors', fieldErrors } : { kind: 'unexpected' };
    }
    case 'rate_limited':
      return { kind: 'rate_limited', seconds: parseRetryAfter(retryAfter) };
    case 'session_not_established':
      return { kind: 'session_not_established' };
    default:
      return { kind: 'unexpected' };
  }
}
