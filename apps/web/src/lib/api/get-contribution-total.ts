import 'server-only';
import type { GetContributionTotalData } from '@archipelago/api-client';
import { API_TIMEOUT_MS, parseApiBaseUrl } from './config';
import { apiFailure, unexpectedFailure } from './errors';
import { getLiveAccessToken } from './live-access-token';
import type { Result } from './types';

const TOTAL_PATH = '/api/v1/contributions/total' satisfies GetContributionTotalData['url'];

/** The total time and the number of the Contributions that match; the echoed range is dropped. */
export type ContributionTotal = { totalMinutes: number; count: number };
export type ContributionTotalQuery = {
  from?: string;
  to?: string;
  projectId?: string;
  goalId?: string;
  excludeId?: string;
};

const FILTER_KEYS = ['from', 'to', 'projectId', 'goalId'] as const;
const QUERY_KEYS = [...FILTER_KEYS, 'excludeId'] as const;

function toTotal(body: unknown): ContributionTotal | null {
  if (typeof body !== 'object' || body === null) return null;
  const { totalMinutes, count } = body as Record<string, unknown>;
  return typeof totalMinutes === 'number' && typeof count === 'number'
    ? { totalMinutes, count }
    : null;
}

/** The total of the Contributions that match the filters: no `limit`. Never throws, retries or logs (AGENTS.md §7). */
export async function getContributionTotal(
  query: ContributionTotalQuery,
): Promise<Result<ContributionTotal>> {
  try {
    const token = await getLiveAccessToken();
    if (!token.ok) return token;

    const params = new URLSearchParams();
    for (const key of QUERY_KEYS) {
      const value = query[key];
      if (value !== undefined) params.set(key, value);
    }
    const search = params.toString();
    const response = await fetch(
      `${parseApiBaseUrl(process.env)}${TOTAL_PATH}${search ? `?${search}` : ''}`,
      {
        method: 'GET',
        headers: { Authorization: `Bearer ${token.data}` },
        cache: 'no-store',
        signal: AbortSignal.timeout(API_TIMEOUT_MS),
      },
    );
    if (response.status !== 200) {
      return await apiFailure(response, {
        expected: [
          [401, 'session_invalid'],
          [401, 'session_expired'],
        ],
        fields: [...FILTER_KEYS],
      });
    }
    const total = toTotal(await response.json());
    return total ? { ok: true, data: total } : unexpectedFailure;
  } catch {
    return unexpectedFailure;
  }
}
