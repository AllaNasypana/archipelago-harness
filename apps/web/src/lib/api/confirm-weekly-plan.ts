import 'server-only';
import type { ConfirmWeeklyPlanData } from '@archipelago/api-client';
import { API_TIMEOUT_MS, parseApiBaseUrl } from './config';
import { apiFailure, unexpectedFailure } from './errors';
import { toRead, type WeeklyPlanRead } from './get-weekly-plan';
import { getLiveAccessToken } from './live-access-token';
import type { ApiFailure, Result } from './types';

const PLAN_PATH = '/api/v1/focus/plans/{week}' satisfies ConfirmWeeklyPlanData['url'];

const GOAL_REFUSALS = ['project_archived', 'goal_archived', 'goal_completed'];
const GOAL_KEY = /^goals\.(\d+)\.goalId$/;

type ConfirmBody = {
  version: number;
  /** The Planned text may be a number or a text as typed: the api refuses what is not a bound. */
  goals: { goalId: string; plannedAttention: number | string }[];
};

/** A Goal refusal keeps `goals.<i>.goalId` of the sent Goals only (D-06-14); else `unexpected`. */
async function withRefusedGoals(
  failure: ApiFailure,
  response: Response,
  sentCount: number,
): Promise<ApiFailure> {
  const body: unknown = await response.json().catch(() => null);
  const fieldErrors =
    typeof body === 'object' && body !== null
      ? (body as { fieldErrors?: unknown }).fieldErrors
      : null;
  if (typeof fieldErrors !== 'object' || fieldErrors === null) return unexpectedFailure;

  const entries = Object.entries(fieldErrors);
  const usable =
    entries.length > 0 &&
    entries.every(([key, codes]) => {
      const index = GOAL_KEY.exec(key)?.[1];
      return (
        index !== undefined &&
        Number(index) < sentCount &&
        Array.isArray(codes) &&
        codes.length > 0 &&
        codes.every((code) => GOAL_REFUSALS.includes(code))
      );
    });
  return usable
    ? {
        ...failure,
        error: { ...failure.error, fieldErrors: fieldErrors as Record<string, string[]> },
      }
    : unexpectedFailure;
}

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
        expected: [
          [401, 'session_invalid'],
          [401, 'session_expired'],
          [409, 'stale_write'],
          [422, 'week_in_past'],
          [422, 'week_beyond_planning_range'],
          [409, 'week_finalized'],
          [409, 'project_archived'],
          [409, 'goal_archived'],
          [409, 'goal_completed'],
        ],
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
