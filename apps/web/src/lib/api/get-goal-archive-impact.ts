import 'server-only';
import type { GetGoalArchiveImpactData } from '@archipelago/api-client';
import { type AffectedWeek, parseAffectedWeeks } from './affected-weeks';
import { API_TIMEOUT_MS, parseApiBaseUrl } from './config';
import { apiFailure, unexpectedFailure } from './errors';
import { getLiveAccessToken } from './live-access-token';
import type { Result } from './types';

const IMPACT_PATH =
  '/api/v1/focus/impact/goal-archive/{goalId}' satisfies GetGoalArchiveImpactData['url'];

/** The Weeks whose plans a Goal's archiving makes need a review. Never throws, retries or logs. */
export async function getGoalArchiveImpact(
  goalId: string,
): Promise<Result<{ weeks: AffectedWeek[] }>> {
  try {
    const token = await getLiveAccessToken();
    if (!token.ok) return token;

    const response = await fetch(
      `${parseApiBaseUrl(process.env)}${IMPACT_PATH.replace('{goalId}', encodeURIComponent(goalId))}`,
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
          [403, 'forbidden'],
          [404, 'goal_not_found'],
        ],
        fields: [],
      });
    }
    const body: unknown = await response.json();
    if (typeof body !== 'object' || body === null) return unexpectedFailure;
    const record = body as Record<string, unknown>;
    const weeks = parseAffectedWeeks(record.weeks);
    return weeks ? { ok: true, data: { weeks } } : unexpectedFailure;
  } catch {
    return unexpectedFailure;
  }
}
