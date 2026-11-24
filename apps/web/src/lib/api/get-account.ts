import 'server-only';
import type { AccountResponseDto, GetAccountData } from '@archipelago/api-client';
import { API_TIMEOUT_MS, parseApiBaseUrl } from './config';
import { apiFailure, unexpectedFailure } from './errors';
import { getLiveAccessToken } from './live-access-token';
import type { Result } from './types';

const ACCOUNT_PATH = '/api/v1/account' satisfies GetAccountData['url'];

export type Account = Pick<AccountResponseDto, 'fullName' | 'email' | 'emailVerified'>;

function isAccountBody(body: unknown): body is Account {
  if (typeof body !== 'object' || body === null) return false;
  const { fullName, email, emailVerified } = body as Record<string, unknown>;
  return (
    typeof fullName === 'string' && typeof email === 'string' && typeof emailVerified === 'boolean'
  );
}

/** One authenticated call to NestJS; never throws, never retries, never logs (AGENTS.md §7). */
export async function getAccount(): Promise<Result<Account>> {
  try {
    const token = await getLiveAccessToken();
    if (!token.ok) return token;

    const response = await fetch(`${parseApiBaseUrl(process.env)}${ACCOUNT_PATH}`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${token.data}` },
      cache: 'no-store',
      signal: AbortSignal.timeout(API_TIMEOUT_MS),
    });
    if (response.status !== 200) {
      return await apiFailure(response, {
        expected: [
          [401, 'session_invalid'],
          [401, 'session_expired'],
        ],
        fields: [],
      });
    }

    const body: unknown = await response.json();
    return isAccountBody(body)
      ? {
          ok: true,
          data: { fullName: body.fullName, email: body.email, emailVerified: body.emailVerified },
        }
      : unexpectedFailure;
  } catch {
    return unexpectedFailure;
  }
}
