import 'server-only';
import { API_TIMEOUT_MS, parseApiBaseUrl } from './config';
import { apiFailure, unexpectedFailure } from './errors';
import { isGoalBody } from './get-goal';
import { getLiveAccessToken } from './live-access-token';
import type { Result } from './types';

/** One authenticated body-less `POST` to NestJS; never throws, never retries, never logs (AGENTS.md §7). */
export async function callGoalTransition(
  id: string,
  path: string,
  expected409: readonly string[] = [],
): Promise<Result<{ id: string }>> {
  try {
    const token = await getLiveAccessToken();
    if (!token.ok) return token;
    const response = await fetch(
      `${parseApiBaseUrl(process.env)}${path.replace('{id}', encodeURIComponent(id))}`,
      {
        method: 'POST',
        headers: { Authorization: `Bearer ${token.data}` },
        cache: 'no-store',
        signal: AbortSignal.timeout(API_TIMEOUT_MS),
      },
    );
    if (response.status === 200) {
      const body: unknown = await response.json().catch(() => null);
      return isGoalBody(body) ? { ok: true, data: { id: body.id } } : unexpectedFailure;
    }
    return await apiFailure(response, {
      expected: [
        [401, 'session_invalid'],
        [401, 'session_expired'],
        [409, 'project_archived'],
        ...expected409.map((code): [number, string] => [409, code]),
      ],
      fields: [],
    });
  } catch {
    return unexpectedFailure;
  }
}
