import 'server-only';
import type {
  ConfirmPasswordResetData,
  ConfirmPasswordResetRequestDto,
} from '@archipelago/api-client';
import { API_TIMEOUT_MS, parseApiBaseUrl } from './config';
import { apiFailure, unexpectedFailure } from './errors';
import type { ApiFailure, Result } from './types';

const PATH = '/api/v1/auth/password-reset/confirm' satisfies ConfirmPasswordResetData['url'];

/** A malformed token answers like a NestJS `password_reset_link_invalid`. */
export const invalidResetLink: ApiFailure = {
  ok: false,
  status: 422,
  error: { code: 'password_reset_link_invalid' },
};

/** One anonymous call to NestJS; never throws, never retries, never logs (AGENTS.md §7). */
export async function confirmPasswordReset({
  token,
  password,
  passwordConfirmation,
}: ConfirmPasswordResetRequestDto): Promise<Result<null>> {
  try {
    const response = await fetch(`${parseApiBaseUrl(process.env)}${PATH}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        token,
        password,
        passwordConfirmation,
      } satisfies ConfirmPasswordResetRequestDto),
      cache: 'no-store',
      signal: AbortSignal.timeout(API_TIMEOUT_MS),
    });
    if (response.status === 204) return { ok: true, data: null };

    const failure = await apiFailure(response, {
      expected: [
        [422, 'password_reset_link_expired'],
        [422, 'password_reset_link_invalid'],
      ],
      fields: ['token', 'password', 'passwordConfirmation'],
    });
    return failure.error.fieldErrors?.token ? invalidResetLink : failure;
  } catch {
    return unexpectedFailure;
  }
}
