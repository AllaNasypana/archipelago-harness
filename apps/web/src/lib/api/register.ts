import 'server-only';
import type {
  RegisterData,
  RegisterRequestDto,
  RegisterResponseDto,
} from '@archipelago/api-client';
import { API_TIMEOUT_MS, parseApiBaseUrl } from './config';
import { apiFailure, unexpectedFailure } from './errors';
import type { ApiFailure, Result } from './types';

const REGISTER_PATH = '/api/v1/auth/register' satisfies RegisterData['url'];

/** The account may exist but the BFF holds no session for it (AC-5). */
export const sessionNotEstablished: ApiFailure = {
  ok: false,
  status: 500,
  error: { code: 'session_not_established' },
};

function isRegisterResponse(body: unknown): body is RegisterResponseDto {
  return (
    typeof body === 'object' &&
    body !== null &&
    'accessToken' in body &&
    typeof body.accessToken === 'string' &&
    'accessTokenExpiresAt' in body &&
    typeof body.accessTokenExpiresAt === 'string' &&
    'refreshToken' in body &&
    typeof body.refreshToken === 'string' &&
    'sessionExpiresAt' in body &&
    typeof body.sessionExpiresAt === 'string'
  );
}

/** One call to NestJS; never throws, never retries, never logs (AGENTS.md §7). */
export async function register(
  body: RegisterRequestDto,
  clientIp: string | null,
): Promise<Result<RegisterResponseDto>> {
  try {
    const headers = new Headers({ 'Content-Type': 'application/json' });
    if (clientIp !== null) headers.set('X-Client-Ip', clientIp);

    const { fullName, email, password, passwordConfirmation, acceptTerms, timeZone, locale } = body;
    const response = await fetch(`${parseApiBaseUrl(process.env)}${REGISTER_PATH}`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        fullName,
        email,
        password,
        passwordConfirmation,
        acceptTerms,
        ...(timeZone !== undefined && { timeZone }),
        ...(locale !== undefined && { locale }),
      }),
      signal: AbortSignal.timeout(API_TIMEOUT_MS),
    });

    if (response.status === 201) {
      // The account exists, so an unreadable answer is not a plain failure (C3).
      const created: unknown = await response.json().catch(() => null);
      if (!isRegisterResponse(created)) return sessionNotEstablished;
      const { accessToken, accessTokenExpiresAt, refreshToken, sessionExpiresAt } = created;
      return {
        ok: true,
        data: { accessToken, accessTokenExpiresAt, refreshToken, sessionExpiresAt },
      };
    }

    const failure = await apiFailure(response, {
      expected: [
        [409, 'email_already_registered'],
        [429, 'rate_limited'],
      ],
      fields: ['fullName', 'email', 'password', 'passwordConfirmation', 'acceptTerms'],
    });
    if (failure.status === 409) {
      return {
        ...failure,
        error: { ...failure.error, fieldErrors: { email: [failure.error.code] } },
      };
    }
    return failure;
  } catch {
    return unexpectedFailure;
  }
}
