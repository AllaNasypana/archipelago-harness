import 'server-only';
import type {
  RequestVerificationEmailData,
  RequestVerificationEmailDto,
} from '@archipelago/api-client';
import { API_TIMEOUT_MS, parseApiBaseUrl } from './config';
import { apiFailure, unexpectedFailure } from './errors';
import { getLiveAccessToken } from './live-access-token';
import type { Result } from './types';

type ResendLocale = NonNullable<RequestVerificationEmailDto['locale']>;

const PATH = '/api/v1/account/verification-email' satisfies RequestVerificationEmailData['url'];

/** One authenticated call to NestJS; never throws, never retries, never logs (AGENTS.md §7). */
export async function requestVerificationEmail(
  locale: ResendLocale,
  clientIp: string | null,
): Promise<Result<null>> {
  try {
    const token = await getLiveAccessToken();
    if (!token.ok) return token;

    const headers = new Headers({
      Authorization: `Bearer ${token.data}`,
      'Content-Type': 'application/json',
    });
    if (clientIp !== null) headers.set('X-Client-Ip', clientIp);

    const response = await fetch(`${parseApiBaseUrl(process.env)}${PATH}`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ locale } satisfies RequestVerificationEmailDto),
      cache: 'no-store',
      signal: AbortSignal.timeout(API_TIMEOUT_MS),
    });
    if (response.status === 204) return { ok: true, data: null };
    return await apiFailure(response, {
      expected: [
        [401, 'session_invalid'],
        [401, 'session_expired'],
        [409, 'email_already_verified'],
        [429, 'rate_limited'],
      ],
      fields: [],
    });
  } catch {
    return unexpectedFailure;
  }
}
