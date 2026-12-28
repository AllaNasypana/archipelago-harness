import 'server-only';
import type { GetWeekPlanningStateData } from '@archipelago/api-client';
import { API_TIMEOUT_MS, parseApiBaseUrl } from './config';
import { apiFailure, unexpectedFailure } from './errors';
import { getLiveAccessToken } from './live-access-token';
import { isDateShape } from '@/lib/utils/is-date-shape';
import type { Result } from './types';

const PLANNING_STATE_PATH =
  '/api/v1/focus/planning-state' satisfies GetWeekPlanningStateData['url'];
const KINDS = ['current', 'past', 'future'] as const;

export type PlanningState = {
  weekStart: string;
  weekEnd: string;
  kind: (typeof KINDS)[number];
  finalized: boolean;
  reviewable: boolean;
  plannable: boolean;
  currentWeekStart: string;
  lastPlannableWeekStart: string;
  lastPlannableWeekEnd: string;
  previousWeekStart: string | null;
  nextWeekStart: string | null;
};

const isNeighbour = (value: unknown): value is string | null =>
  value === null || isDateShape(value);

function toState(body: unknown): PlanningState | null {
  if (typeof body !== 'object' || body === null) return null;
  const b = body as Record<string, unknown>;
  const { kind } = b;
  if (
    !isDateShape(b.weekStart) ||
    !isDateShape(b.weekEnd) ||
    !KINDS.some((known) => known === kind) ||
    typeof b.finalized !== 'boolean' ||
    typeof b.reviewable !== 'boolean' ||
    typeof b.plannable !== 'boolean' ||
    !isDateShape(b.currentWeekStart) ||
    !isDateShape(b.lastPlannableWeekStart) ||
    !isDateShape(b.lastPlannableWeekEnd) ||
    !isNeighbour(b.previousWeekStart) ||
    !isNeighbour(b.nextWeekStart)
  ) {
    return null;
  }
  return {
    weekStart: b.weekStart,
    weekEnd: b.weekEnd,
    kind: kind as PlanningState['kind'],
    finalized: b.finalized,
    reviewable: b.reviewable,
    plannable: b.plannable,
    currentWeekStart: b.currentWeekStart,
    lastPlannableWeekStart: b.lastPlannableWeekStart,
    lastPlannableWeekEnd: b.lastPlannableWeekEnd,
    previousWeekStart: b.previousWeekStart,
    nextWeekStart: b.nextWeekStart,
  };
}

/**
 * The planning state of the week of a date as the api states it (ADR-014 → Web); the web computes
 * no week. Never throws, never retries, never logs (AGENTS.md §7).
 */
export async function getWeekPlanningState(week: string): Promise<Result<PlanningState>> {
  try {
    const token = await getLiveAccessToken();
    if (!token.ok) return token;

    const response = await fetch(
      `${parseApiBaseUrl(process.env)}${PLANNING_STATE_PATH}?week=${encodeURIComponent(week)}`,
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
    const state = toState(await response.json());
    return state ? { ok: true, data: state } : unexpectedFailure;
  } catch {
    return unexpectedFailure;
  }
}
