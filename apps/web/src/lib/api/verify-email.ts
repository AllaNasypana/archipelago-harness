import 'server-only';
import type { VerifyEmailData, VerifyEmailRequestDto } from '@archipelago/api-client';
import { API_TIMEOUT_MS, parseApiBaseUrl } from './config';
import { apiFailure, unexpectedFailure } from './errors';
import type { ApiFailure, Result } from './types';

const VERIFY_EMAIL_PATH = '/api/v1/auth/verify-email' satisfies VerifyEmailData['url'];

/** A malformed token answers like a NestJS `verification_link_invalid` (C7). */
export const invalidLink: ApiFailure = {
  ok: false,
  status: 422,
  error: { code: 'verification_link_invalid' },
};

async function isValidationFailure(response: Response): Promise<boolean> {
  const body: unknown = await response.json().catch(() => null);
  return (
    typeof body === 'object' && body !== null && 'code' in body && body.code === 'validation_failed'
  );
}

/** One unauthenticated call to NestJS; never throws, never retries, never logs (AGENTS.md §7). */
export async function verifyEmail(token: string): Promise<Result<null>> {
  try {
    const response = await fetch(`${parseApiBaseUrl(process.env)}${VERIFY_EMAIL_PATH}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token } satisfies VerifyEmailRequestDto),
      cache: 'no-store',
      signal: AbortSignal.timeout(API_TIMEOUT_MS),
    });

    if (response.status === 204) return { ok: true, data: null };
    if (response.status === 400) {
      return (await isValidationFailure(response)) ? invalidLink : unexpectedFailure;
    }
    return await apiFailure(response, {
      expected: [
        [422, 'verification_link_expired'],
        [422, 'verification_link_invalid'],
      ],
      fields: [],
    });
  } catch {
    return unexpectedFailure;
  }
}
