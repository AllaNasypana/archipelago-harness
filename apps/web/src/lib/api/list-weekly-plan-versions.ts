import 'server-only';
import type { ListWeeklyPlanVersionsData } from '@archipelago/api-client';
import { API_TIMEOUT_MS, parseApiBaseUrl } from './config';
import { apiFailure, unexpectedFailure } from './errors';
import {
  isRecord,
  toGoal,
  toReasons,
  type NeedsReviewReason,
  type PlanGoal,
} from './get-weekly-plan';
import { getLiveAccessToken } from './live-access-token';
import type { Result } from './types';

const VERSIONS_PATH =
  '/api/v1/focus/plans/{week}/versions' satisfies ListWeeklyPlanVersionsData['url'];

export type PlanHistoryItem = {
  number: number;
  confirmedAt: string;
  original: boolean;
  current: boolean;
  goals: PlanGoal[];
  totalPlannedAttention: number;
  unallocated: number;
  needsReview: boolean;
  needsReviewReasons: NeedsReviewReason[];
};

export type PlanHistory = { timeZone: string; items: PlanHistoryItem[] };

function toItem(value: unknown): PlanHistoryItem | null {
  if (!isRecord(value) || !Array.isArray(value.goals)) return null;
  const {
    number,
    confirmedAt,
    original,
    current,
    totalPlannedAttention,
    unallocated,
    needsReview,
  } = value;
  const goals = value.goals.map(toGoal);
  const needsReviewReasons = toReasons(value.needsReviewReasons);
  if (
    !needsReviewReasons ||
    !Number.isInteger(number) ||
    (number as number) < 1 ||
    typeof confirmedAt !== 'string' ||
    typeof original !== 'boolean' ||
    typeof current !== 'boolean' ||
    !Number.isInteger(totalPlannedAttention) ||
    !Number.isInteger(unallocated) ||
    typeof needsReview !== 'boolean' ||
    goals.some((goal) => goal === null)
  ) {
    return null;
  }
  return {
    number: number as number,
    confirmedAt,
    original,
    current,
    goals: goals as PlanGoal[],
    totalPlannedAttention: totalPlannedAttention as number,
    unallocated: unallocated as number,
    needsReview,
    needsReviewReasons,
  };
}

export function toHistory(body: unknown): PlanHistory | null {
  if (!isRecord(body) || typeof body.timeZone !== 'string' || body.timeZone === '') return null;
  if (!Array.isArray(body.items)) return null;
  const items = body.items.map(toItem);
  if (items.some((item) => item === null)) return null;
  return { timeZone: body.timeZone, items: items as PlanHistoryItem[] };
}

/**
 * Every confirmed version of a week, newest first, as the api states it; `items` is empty without
 * a plan. Never throws, never retries, never logs (AGENTS.md §7).
 */
export async function listWeeklyPlanVersions(week: string): Promise<Result<PlanHistory>> {
  try {
    const token = await getLiveAccessToken();
    if (!token.ok) return token;

    const response = await fetch(
      `${parseApiBaseUrl(process.env)}${VERSIONS_PATH.replace('{week}', encodeURIComponent(week))}`,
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
        fields: ['week'],
      });
    }
    const history = toHistory(await response.json());
    return history ? { ok: true, data: history } : unexpectedFailure;
  } catch {
    return unexpectedFailure;
  }
}
