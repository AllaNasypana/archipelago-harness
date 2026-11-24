import 'server-only';
import type { RequestPasswordResetData, RequestPasswordResetDto } from '@archipelago/api-client';
import { API_TIMEOUT_MS, parseApiBaseUrl } from './config';
import { apiFailure, unexpectedFailure } from './errors';
import type { Result } from './types';

const PATH = '/api/v1/auth/password-reset' satisfies RequestPasswordResetData['url'];

/** One anonymous call to NestJS; never throws, never retries, never logs (AGENTS.md §7). */
export async function requestPasswordReset(
  { email, locale }: RequestPasswordResetDto,
  clientIp: string | null,
): Promise<Result<null>> {
  try {
    const headers = new Headers({ 'Content-Type': 'application/json' });
    if (clientIp !== null) headers.set('X-Client-Ip', clientIp);

    const response = await fetch(`${parseApiBaseUrl(process.env)}${PATH}`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ email, locale } satisfies RequestPasswordResetDto),
      cache: 'no-store',
      signal: AbortSignal.timeout(API_TIMEOUT_MS),
    });
    if (response.status === 204) return { ok: true, data: null };
    return await apiFailure(response, { expected: [[429, 'rate_limited']], fields: ['email'] });
  } catch {
    return unexpectedFailure;
  }
}
