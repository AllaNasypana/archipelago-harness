import 'server-only';
import type { GetWeekReviewData, PastWeekResponseDto } from '@archipelago/api-client';
import { isDateShape } from '@/lib/utils/is-date-shape';
import { isCount } from './body-checks';
import { API_TIMEOUT_MS, parseApiBaseUrl } from './config';
import { apiFailure, unexpectedFailure } from './errors';
import { isRecord } from './get-weekly-plan';
import { toWeek } from './list-past-weeks';
import { getLiveAccessToken } from './live-access-token';
import type { Result } from './types';
import {
  toComparedVersion,
  toGoalFields,
  type ComparedVersion,
  type GoalFields,
} from './version-attention';

const WEEK_REVIEW_PATH = '/api/v1/reflections/weeks/{week}' satisfies GetWeekReviewData['url'];

/** A reviewed Goal's progress over the week, as the api gives it. */
export type WeekGoalProgress = GoalFields & {
  start: number;
  end: number;
  change: number;
};

/** A Goal with time in the week and its minutes on each of the seven days. */
export type WeekGoalDays = GoalFields & { days: { date: string; minutes: number }[] };

/** The review of one past week; both versions are `null` without a confirmed plan. */
export type WeekReview = Pick<
  PastWeekResponseDto,
  'weekStart' | 'weekEnd' | 'status' | 'timeZone' | 'finalizedAt'
> & {
  /** What Finalize Week confirms; the form of the value is the api's. */
  reviewVersion: string;
  trackedMinutes: number;
  original: ComparedVersion | null;
  current: ComparedVersion | null;
  progress: WeekGoalProgress[];
  weeklyAttention: WeekGoalDays[];
};

function toGoalProgress(value: unknown): WeekGoalProgress | null {
  const goal = toGoalFields(value);
  if (!goal || !isRecord(value)) return null;
  const { start, end, change } = value;
  return isCount(start) && isCount(end) && Number.isInteger(change)
    ? { ...goal, start, end, change: change as number }
    : null;
}

function toDay(value: unknown): WeekGoalDays['days'][number] | null {
  if (!isRecord(value)) return null;
  const { date, minutes } = value;
  return isDateShape(date) && isCount(minutes) ? { date, minutes } : null;
}

function toGoalDays(value: unknown): WeekGoalDays | null {
  const goal = toGoalFields(value);
  if (!goal || !isRecord(value) || !Array.isArray(value.days) || value.days.length !== 7) {
    return null;
  }
  const days = value.days.map(toDay);
  return days.includes(null) ? null : { ...goal, days: days as WeekGoalDays['days'] };
}

function toWeekReview(body: unknown): WeekReview | null {
  const week = toWeek(body);
  if (!week || !isRecord(body) || !isRecord(body.attention)) return null;
  const { reviewVersion } = body;
  if (typeof reviewVersion !== 'string') return null;
  const { trackedMinutes, original, current } = body.attention;
  if (!isCount(trackedMinutes) || !Array.isArray(body.progress)) return null;
  const progress = body.progress.map(toGoalProgress);
  if (progress.includes(null) || !Array.isArray(body.weeklyAttention)) return null;
  const weeklyAttention = body.weeklyAttention.map(toGoalDays);
  if (weeklyAttention.includes(null)) return null;
  const review = {
    ...week,
    reviewVersion,
    trackedMinutes,
    progress: progress as WeekGoalProgress[],
    weeklyAttention: weeklyAttention as WeekGoalDays[],
  };
  if (original === null && current === null) return { ...review, original, current };
  const hasTime = trackedMinutes > 0;
  const comparedOriginal = toComparedVersion(original, hasTime);
  const comparedCurrent = toComparedVersion(current, hasTime);
  return comparedOriginal && comparedCurrent
    ? { ...review, original: comparedOriginal, current: comparedCurrent }
    : null;
}

/**
 * The review of a week, only the fields the page shows. Never throws, never retries, never logs
 * (AGENTS.md §7).
 */
export async function getWeekReview(week: string): Promise<Result<WeekReview>> {
  try {
    const token = await getLiveAccessToken();
    if (!token.ok) return token;

    const path = WEEK_REVIEW_PATH.replace('{week}', encodeURIComponent(week));
    const response = await fetch(`${parseApiBaseUrl(process.env)}${path}`, {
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
        fields: ['week'],
      });
    }
    const review = toWeekReview(await response.json());
    return review ? { ok: true, data: review } : unexpectedFailure;
  } catch {
    return unexpectedFailure;
  }
}
