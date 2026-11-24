import 'server-only';
import type { RefreshSessionData, RefreshSessionResponse } from '@archipelago/api-client';
import type { RenewedCredentials } from '@/lib/auth/types';
import { API_TIMEOUT_MS, parseApiBaseUrl } from './config';
import { apiFailure, unexpectedFailure } from './errors';
import type { Result } from './types';

const REFRESH_PATH = '/api/v1/auth/refresh' satisfies RefreshSessionData['url'];

type RefreshBody = Pick<
  RefreshSessionResponse,
  'accessToken' | 'refreshToken' | 'accessTokenExpiresAt'
>;

function isRefreshBody(body: unknown): body is RefreshBody {
  if (typeof body !== 'object' || body === null) return false;
  const fields: (keyof RefreshBody)[] = ['accessToken', 'refreshToken', 'accessTokenExpiresAt'];
  return fields.every((field) => typeof (body as Record<string, unknown>)[field] === 'string');
}

/** One call to NestJS; never throws, never retries, never logs (AGENTS.md §7). */
export async function refreshSession(refreshToken: string): Promise<Result<RenewedCredentials>> {
  try {
    const response = await fetch(`${parseApiBaseUrl(process.env)}${REFRESH_PATH}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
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
    if (!isRefreshBody(body)) return unexpectedFailure;
    const accessTokenExpiresAt = new Date(body.accessTokenExpiresAt);
    if (Number.isNaN(accessTokenExpiresAt.getTime())) return unexpectedFailure;
    return {
      ok: true,
      data: {
        accessToken: body.accessToken,
        refreshToken: body.refreshToken,
        accessTokenExpiresAt,
      },
    };
  } catch {
    return unexpectedFailure;
  }
}
