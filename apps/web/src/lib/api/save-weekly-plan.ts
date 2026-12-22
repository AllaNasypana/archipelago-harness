import 'server-only';
import type { SaveWeeklyPlanData } from '@archipelago/api-client';
import { API_TIMEOUT_MS, parseApiBaseUrl } from './config';
import { apiFailure, unexpectedFailure } from './errors';
import { toRead, type WeeklyPlanRead } from './get-weekly-plan';
import { getLiveAccessToken } from './live-access-token';
import { GOAL_REFUSALS, PLAN_EXPECTED, withRefusedGoals } from './plan-refusals';
import type { Result } from './types';

const PLAN_PATH = '/api/v1/focus/plans/{week}' satisfies SaveWeeklyPlanData['url'];

type SaveBody = {
  /** The Current version the edit opened; the api answers `409 stale_write` for another one. */
  version: number;
  /** The Planned text may be a number or a text as typed: the api refuses what is not a bound. */
  goals: { goalId: string; plannedAttention: number | string }[];
};

/** Saves the edited plan of a week. Never throws, never retries, never logs (AGENTS.md §7). */
export async function saveWeeklyPlan(
  week: string,
  { version, goals }: SaveBody,
): Promise<Result<WeeklyPlanRead>> {
  try {
    const token = await getLiveAccessToken();
    if (!token.ok) return token;

    const response = await fetch(
      `${parseApiBaseUrl(process.env)}${PLAN_PATH.replace('{week}', encodeURIComponent(week))}`,
      {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${token.data}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          version,
          goals: goals.map(({ goalId, plannedAttention }) => ({ goalId, plannedAttention })),
        }),
        cache: 'no-store',
        signal: AbortSignal.timeout(API_TIMEOUT_MS),
      },
    );
    if (response.status !== 200) {
      const failure = await apiFailure(response.clone(), { expected: PLAN_EXPECTED, fields: [] });
      return GOAL_REFUSALS.includes(failure.error.code)
        ? await withRefusedGoals(failure, response, goals.length)
        : failure;
    }
    const read = toRead(await response.json().catch(() => null));
    return read?.plan ? { ok: true, data: read } : unexpectedFailure;
  } catch {
    return unexpectedFailure;
  }
}
