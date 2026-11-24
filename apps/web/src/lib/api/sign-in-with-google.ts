import 'server-only';
import type {
  GoogleSignInRequestDto,
  SignInResponse,
  SignInWithGoogleData,
} from '@archipelago/api-client';
import { API_TIMEOUT_MS, parseApiBaseUrl } from './config';
import { apiFailure, unexpectedFailure } from './errors';
import type { Result } from './types';

const SIGN_IN_WITH_GOOGLE_PATH =
  '/api/v1/auth/google/sign-in' satisfies SignInWithGoogleData['url'];

export type GoogleSignInResult = { credentials: SignInResponse; isNewAccount: boolean };

function isGoogleSignInResponse(body: unknown): body is SignInResponse & { isNewAccount: boolean } {
  if (typeof body !== 'object' || body === null) return false;
  const fields = body as Record<string, unknown>;
  const credentials = ['accessToken', 'accessTokenExpiresAt', 'refreshToken', 'sessionExpiresAt'];
  return (
    credentials.every((field) => typeof fields[field] === 'string') &&
    typeof fields.isNewAccount === 'boolean'
  );
}

/** One call to NestJS; never throws, never retries, never logs (AGENTS.md §7). */
export async function signInWithGoogle(
  { code, codeVerifier, nonce, locale, timeZone }: GoogleSignInRequestDto,
  clientIp: string | null,
): Promise<Result<GoogleSignInResult>> {
  try {
    const headers = new Headers({ 'Content-Type': 'application/json' });
    if (clientIp !== null) headers.set('X-Client-Ip', clientIp);

    const response = await fetch(`${parseApiBaseUrl(process.env)}${SIGN_IN_WITH_GOOGLE_PATH}`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ code, codeVerifier, nonce, locale, timeZone }),
      signal: AbortSignal.timeout(API_TIMEOUT_MS),
    });
    if (response.status !== 200) {
      return await apiFailure(response, {
        expected: [
          [401, 'google_sign_in_failed'],
          [429, 'rate_limited'],
        ],
        fields: [],
      });
    }

    const body: unknown = await response.json();
    if (!isGoogleSignInResponse(body)) return unexpectedFailure;
    const { accessToken, accessTokenExpiresAt, refreshToken, sessionExpiresAt, isNewAccount } =
      body;
    return {
      ok: true,
      data: {
        credentials: { accessToken, accessTokenExpiresAt, refreshToken, sessionExpiresAt },
        isNewAccount,
      },
    };
  } catch {
    return unexpectedFailure;
  }
}
