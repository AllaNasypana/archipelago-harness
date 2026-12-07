import 'server-only';
import type { CountGoalsData } from '@archipelago/api-client';
import { API_TIMEOUT_MS, parseApiBaseUrl } from './config';
import { apiFailure, unexpectedFailure } from './errors';
import { getLiveAccessToken } from './live-access-token';
import type { Result } from './types';

const COUNTS_PATH = '/api/v1/goals/counts' satisfies CountGoalsData['url'];

export type GoalCount = { projectId: string; goalCount: number };

function isGoalCountBody(value: unknown): value is GoalCount {
  if (typeof value !== 'object' || value === null) return false;
  const { projectId, goalCount } = value as Record<string, unknown>;
  return (
    typeof projectId === 'string' &&
    typeof goalCount === 'number' &&
    Number.isInteger(goalCount) &&
    goalCount >= 0
  );
}

function toCounts(body: unknown): GoalCount[] | null {
  if (typeof body !== 'object' || body === null) return null;
  const { items } = body as Record<string, unknown>;
  if (!Array.isArray(items) || !items.every(isGoalCountBody)) return null;
  return items.map(({ projectId, goalCount }) => ({ projectId, goalCount }));
}

/**
 * The Goal count of every Project that has Goals (archived Goals included).
 * Never throws, never retries, never logs (AGENTS.md §7).
 */
export async function countGoals(): Promise<Result<GoalCount[]>> {
  try {
    const token = await getLiveAccessToken();
    if (!token.ok) return token;

    const response = await fetch(`${parseApiBaseUrl(process.env)}${COUNTS_PATH}`, {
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
    const counts = toCounts(await response.json());
    return counts ? { ok: true, data: counts } : unexpectedFailure;
  } catch {
    return unexpectedFailure;
  }
}
