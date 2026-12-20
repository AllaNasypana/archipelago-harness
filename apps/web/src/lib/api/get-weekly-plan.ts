import 'server-only';
import type { GetWeeklyPlanData, WeeklyPlanVersionResponseDto } from '@archipelago/api-client';
import { API_TIMEOUT_MS, parseApiBaseUrl } from './config';
import { apiFailure, unexpectedFailure } from './errors';
import { getLiveAccessToken } from './live-access-token';
import type { Result } from './types';

const PLAN_PATH = '/api/v1/focus/plans/{week}' satisfies GetWeeklyPlanData['url'];

export type NeedsReviewReason = WeeklyPlanVersionResponseDto['needsReviewReasons'][number];

export type PlanGoal = {
  goalId: string;
  name: string;
  plannedAttention: number;
  completed: boolean;
  archived: boolean;
  causesNeedsReview: boolean;
  project: { name: string; archived: boolean };
};

export type PlanVersion = {
  version: number;
  confirmedAt: string;
  goals: PlanGoal[];
  totalPlannedAttention: number;
  unallocated: number;
  needsReview: boolean;
  needsReviewReasons: NeedsReviewReason[];
};

export type WeeklyPlanRead = { timeZone: string; plan: PlanVersion | null };

export const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** The reasons of a plan read, or null for a value that is no list of the two known reasons. */
export function toReasons(value: unknown): NeedsReviewReason[] | null {
  if (!Array.isArray(value)) return null;
  const known: unknown[] = ['unallocated', 'inactive_goals'] satisfies NeedsReviewReason[];
  return value.every((reason) => known.includes(reason)) ? (value as NeedsReviewReason[]) : null;
}

export function toGoal(value: unknown): PlanGoal | null {
  if (!isRecord(value) || !isRecord(value.project)) return null;
  const { goalId, name, plannedAttention, completed, archived, causesNeedsReview, project } = value;
  if (
    typeof goalId !== 'string' ||
    typeof name !== 'string' ||
    !Number.isInteger(plannedAttention) ||
    typeof completed !== 'boolean' ||
    typeof archived !== 'boolean' ||
    typeof causesNeedsReview !== 'boolean' ||
    typeof project.name !== 'string' ||
    typeof project.archived !== 'boolean'
  ) {
    return null;
  }
  return {
    goalId,
    name,
    plannedAttention: plannedAttention as number,
    completed,
    archived,
    causesNeedsReview,
    project: { name: project.name, archived: project.archived },
  };
}

function toPlan(value: unknown): PlanVersion | null {
  if (!isRecord(value) || !Array.isArray(value.goals)) return null;
  const { version, confirmedAt, totalPlannedAttention, unallocated, needsReview } = value;
  const goals = value.goals.map(toGoal);
  const needsReviewReasons = toReasons(value.needsReviewReasons);
  if (
    !needsReviewReasons ||
    !Number.isInteger(version) ||
    (version as number) < 1 ||
    typeof confirmedAt !== 'string' ||
    !Number.isInteger(totalPlannedAttention) ||
    !Number.isInteger(unallocated) ||
    typeof needsReview !== 'boolean' ||
    goals.some((goal) => goal === null)
  ) {
    return null;
  }
  return {
    version: version as number,
    confirmedAt,
    goals: goals as PlanGoal[],
    totalPlannedAttention: totalPlannedAttention as number,
    unallocated: unallocated as number,
    needsReview,
    needsReviewReasons,
  };
}

export function toRead(body: unknown): WeeklyPlanRead | null {
  if (!isRecord(body) || typeof body.timeZone !== 'string' || body.timeZone === '') return null;
  if (body.plan === null) return { timeZone: body.timeZone, plan: null };
  const plan = toPlan(body.plan);
  return plan ? { timeZone: body.timeZone, plan } : null;
}

/**
 * The confirmed plan of a week as the api states it, or `plan: null` without one. Never throws,
 * never retries, never logs (AGENTS.md §7).
 */
export async function getWeeklyPlan(week: string): Promise<Result<WeeklyPlanRead>> {
  try {
    const token = await getLiveAccessToken();
    if (!token.ok) return token;

    const response = await fetch(
      `${parseApiBaseUrl(process.env)}${PLAN_PATH.replace('{week}', encodeURIComponent(week))}`,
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
    const read = toRead(await response.json());
    return read ? { ok: true, data: read } : unexpectedFailure;
  } catch {
    return unexpectedFailure;
  }
}
