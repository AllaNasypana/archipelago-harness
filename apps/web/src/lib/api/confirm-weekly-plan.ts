import 'server-only';
import type { ConfirmWeeklyPlanData } from '@archipelago/api-client';
import { API_TIMEOUT_MS, parseApiBaseUrl } from './config';
import { apiFailure, unexpectedFailure } from './errors';
import { toRead, type WeeklyPlanRead } from './get-weekly-plan';
import { getLiveAccessToken } from './live-access-token';
import { GOAL_REFUSALS, PLAN_EXPECTED, withRefusedGoals } from './plan-refusals';
import type { Result } from './types';

const PLAN_PATH = '/api/v1/focus/plans/{week}' satisfies ConfirmWeeklyPlanData['url'];

type ConfirmBody = {
  version: number;
  /** The Planned text may be a number or a text as typed: the api refuses what is not a bound. */
  goals: { goalId: string; plannedAttention: number | string }[];
};

/**
 * Confirms the first plan of a week (`version` 0). Never throws, never retries, never logs
 * (AGENTS.md §7).
 */
export async function confirmWeeklyPlan(
  week: string,
  { version, goals }: ConfirmBody,
): Promise<Result<WeeklyPlanRead>> {
  try {
    const token = await getLiveAccessToken();
    if (!token.ok) return token;

    const response = await fetch(
      `${parseApiBaseUrl(process.env)}${PLAN_PATH.replace('{week}', encodeURIComponent(week))}`,
      {
        method: 'POST',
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
    if (response.status !== 201) {
      const failure = await apiFailure(response.clone(), {
        expected: PLAN_EXPECTED,
        fields: [],
      });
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
