import 'server-only';
import type { DeleteContributionData } from '@archipelago/api-client';
import { API_TIMEOUT_MS, parseApiBaseUrl } from './config';
import { apiFailure, unexpectedFailure } from './errors';
import { getLiveAccessToken } from './live-access-token';
import type { Result } from './types';

const PATH = '/api/v1/contributions/{id}' satisfies DeleteContributionData['url'];

/** One authenticated call to NestJS; never throws, never retries, never logs (AGENTS.md §7). */
export async function deleteContribution(id: string): Promise<Result<null>> {
  try {
    const token = await getLiveAccessToken();
    if (!token.ok) return token;

    const response = await fetch(
      `${parseApiBaseUrl(process.env)}${PATH.replace('{id}', encodeURIComponent(id))}`,
      {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token.data}` },
        cache: 'no-store',
        signal: AbortSignal.timeout(API_TIMEOUT_MS),
      },
    );

    if (response.status === 204) return { ok: true, data: null };

    return await apiFailure(response, {
      expected: [
        [401, 'session_invalid'],
        [401, 'session_expired'],
        [403, 'forbidden'],
        [404, 'contribution_not_found'],
        [409, 'week_finalized'],
        [409, 'project_archived'],
        [409, 'goal_archived'],
        [409, 'goal_completed'],
        [409, 'stale_write'],
      ],
      fields: [],
    });
  } catch {
    return unexpectedFailure;
  }
}
