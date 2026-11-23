import 'server-only';
import { isSessionEndedCode, SESSION_MISSING_CODE } from '@/lib/utils/session-ended';
import type { ApiFailure } from './types';

type FailureOptions = {
  /** `[status, code]` pairs the caller handles; anything else is `unexpected`. */
  expected: [number, string][];
  /** Field names a `400 validation_failed` may report. */
  fields: string[];
};

export const unexpectedFailure: ApiFailure = {
  ok: false,
  status: 500,
  error: { code: 'unexpected' },
};

export const sessionMissingFailure: ApiFailure = {
  ok: false,
  status: 401,
  error: { code: SESSION_MISSING_CODE },
};

export const sessionExpiredFailure: ApiFailure = {
  ok: false,
  status: 401,
  error: { code: 'session_expired' },
};

async function readJson(response: Response): Promise<Record<string, unknown> | null> {
  try {
    const body: unknown = await response.json();
    return typeof body === 'object' && body !== null && !Array.isArray(body)
      ? (body as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

function fieldErrorsOf(value: unknown, fields: string[]): Record<string, string[]> | null {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return null;
  const entries = Object.entries(value);
  const valid =
    entries.length > 0 &&
    entries.every(
      ([field, codes]) =>
        fields.includes(field) &&
        Array.isArray(codes) &&
        codes.every((code) => typeof code === 'string'),
    );
  return valid ? (value as Record<string, string[]>) : null;
}

/** The one mapper from a non-success NestJS answer to a BFF failure (ADR-008). */
export async function apiFailure(
  response: Response,
  { expected, fields }: FailureOptions,
): Promise<ApiFailure> {
  const body = await readJson(response);
  if (!body || typeof body.code !== 'string') return unexpectedFailure;

  if (response.status === 400 && body.code === 'validation_failed') {
    const fieldErrors = fieldErrorsOf(body.fieldErrors, fields);
    if (fieldErrors) {
      return {
        ok: false,
        status: 400,
        error: { code: 'validation_failed', fieldErrors },
      };
    }
    return unexpectedFailure;
  }

  const known = expected.some(([status, code]) => status === response.status && code === body.code);
  if (!known) return unexpectedFailure;

  const failure: ApiFailure = { ok: false, status: response.status, error: { code: body.code } };
  const retryAfter = response.status === 429 ? response.headers.get('retry-after') : null;
  if (retryAfter !== null) failure.retryAfter = retryAfter;
  return failure;
}

export function bffErrorResponse(failure: ApiFailure): Response {
  const headers = failure.retryAfter ? { 'Retry-After': failure.retryAfter } : undefined;
  return Response.json(failure.error, { status: failure.status, headers });
}

export function isSessionEnded(failure: ApiFailure): boolean {
  return isSessionEndedCode(failure.error.code);
}
