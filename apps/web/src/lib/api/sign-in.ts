import 'server-only';
import type { SignInData, SignInRequest, SignInResponse } from '@archipelago/api-client';
import { API_TIMEOUT_MS, parseApiBaseUrl } from './config';
import { apiFailure, unexpectedFailure } from './errors';
import type { Result } from './types';

const SIGN_IN_PATH = '/api/v1/auth/sign-in' satisfies SignInData['url'];

function isSignInResponse(body: unknown): body is SignInResponse {
  if (typeof body !== 'object' || body === null) return false;
  const fields = ['accessToken', 'accessTokenExpiresAt', 'refreshToken', 'sessionExpiresAt'];
  return fields.every((field) => typeof (body as Record<string, unknown>)[field] === 'string');
}

/** One call to NestJS; never throws, never retries, never logs (AGENTS.md §7). */
export async function signIn(
  { email, password }: SignInRequest,
  clientIp: string | null,
): Promise<Result<SignInResponse>> {
  try {
    const headers = new Headers({ 'Content-Type': 'application/json' });
    if (clientIp !== null) headers.set('X-Client-Ip', clientIp);

    const response = await fetch(`${parseApiBaseUrl(process.env)}${SIGN_IN_PATH}`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ email, password }),
      signal: AbortSignal.timeout(API_TIMEOUT_MS),
    });
    if (response.status !== 200) {
      return await apiFailure(response, {
        expected: [
          [401, 'invalid_credentials'],
          [429, 'rate_limited'],
        ],
        fields: ['email', 'password'],
      });
    }

    const body: unknown = await response.json();
    if (!isSignInResponse(body)) return unexpectedFailure;
    const { accessToken, accessTokenExpiresAt, refreshToken, sessionExpiresAt } = body;
    return {
      ok: true,
      data: { accessToken, accessTokenExpiresAt, refreshToken, sessionExpiresAt },
    };
  } catch {
    return unexpectedFailure;
  }
}
