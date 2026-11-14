import 'server-only';
import type { AccountResponseDto, GetAccountData } from '@archipelago/api-client';
import { getSessionCredentials } from '@/lib/auth/session';
import { parseApiBaseUrl } from './config';
import { apiFailure, unexpectedFailure } from './errors';
import type { Result } from './types';

const ACCOUNT_PATH = '/api/v1/account' satisfies GetAccountData['url'];

const sessionInvalid: Result<never> = {
  ok: false,
  status: 401,
  error: { code: 'session_invalid' },
};

function hasFullName(body: unknown): body is Pick<AccountResponseDto, 'fullName'> {
  return (
    typeof body === 'object' &&
    body !== null &&
    typeof (body as Record<string, unknown>).fullName === 'string'
  );
}

/** One authenticated call to NestJS; never throws, never retries, never logs (AGENTS.md §7). */
export async function getAccount(): Promise<Result<{ fullName: string }>> {
  try {
    const credentials = await getSessionCredentials();
    if (!credentials) return sessionInvalid;

    const response = await fetch(`${parseApiBaseUrl(process.env)}${ACCOUNT_PATH}`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${credentials.accessToken}` },
      cache: 'no-store',
    });
    if (response.status !== 200) {
      return await apiFailure(response, { expected: [[401, 'session_invalid']], fields: [] });
    }

    const body: unknown = await response.json();
    return hasFullName(body) ? { ok: true, data: { fullName: body.fullName } } : unexpectedFailure;
  } catch {
    return unexpectedFailure;
  }
}
