import 'server-only';
import type { GetWeekAttentionData } from '@archipelago/api-client';
import { API_TIMEOUT_MS, parseApiBaseUrl } from './config';
import { apiFailure, unexpectedFailure } from './errors';
import { isRecord } from './get-weekly-plan';
import { getLiveAccessToken } from './live-access-token';
import type { Result } from './types';

const ATTENTION_PATH =
  '/api/v1/analytics/weeks/{week}/attention' satisfies GetWeekAttentionData['url'];

/** A Goal of the attention read; `actual` is the unrounded share, `null` without tracked time. */
export type AttentionGoal = {
  goalId: string;
  name: string;
  completed: boolean;
  archived: boolean;
  project: { name: string; archived: boolean };
  minutes: number;
  actual: number | null;
};
export type AttentionPlannedGoal = AttentionGoal & { plannedAttention: number };
export type VersionAttention = {
  version: number;
  unplannedMinutes: number;
  unplanned: number | null;
  goals: AttentionPlannedGoal[];
  unplannedGoals: AttentionGoal[];
};
export type WeekAttention = {
  trackedMinutes: number;
  original: VersionAttention | null;
  current: VersionAttention | null;
};

const isCount = (value: unknown): value is number =>
  Number.isInteger(value) && (value as number) >= 0;

/** A share is a finite number when time is tracked and `null` when it is not (BR-025). */
const isShare = (value: unknown, hasTime: boolean): value is number | null =>
  hasTime ? typeof value === 'number' && Number.isFinite(value) : value === null;

function toGoal(value: unknown, hasTime: boolean): AttentionGoal | null {
  if (!isRecord(value) || !isRecord(value.project)) return null;
  const { goalId, name, completed, archived, minutes, actual, project } = value;
  if (
    typeof goalId !== 'string' ||
    typeof name !== 'string' ||
    typeof completed !== 'boolean' ||
    typeof archived !== 'boolean' ||
    typeof project.name !== 'string' ||
    typeof project.archived !== 'boolean' ||
    !isCount(minutes) ||
    !isShare(actual, hasTime)
  ) {
    return null;
  }
  return {
    goalId,
    name,
    completed,
    archived,
    project: { name: project.name, archived: project.archived },
    minutes,
    actual,
  };
}

function toPlannedGoal(value: unknown, hasTime: boolean): AttentionPlannedGoal | null {
  const goal = toGoal(value, hasTime);
  if (!goal || !isRecord(value) || !Number.isInteger(value.plannedAttention)) return null;
  return { ...goal, plannedAttention: value.plannedAttention as number };
}

function toVersion(value: unknown, hasTime: boolean): VersionAttention | null {
  if (!isRecord(value) || !Array.isArray(value.goals) || !Array.isArray(value.unplannedGoals)) {
    return null;
  }
  const { version, unplannedMinutes, unplanned } = value;
  const goals = value.goals.map((goal) => toPlannedGoal(goal, hasTime));
  const unplannedGoals = value.unplannedGoals.map((goal) => toGoal(goal, hasTime));
  if (
    !Number.isInteger(version) ||
    (version as number) < 1 ||
    !isCount(unplannedMinutes) ||
    !isShare(unplanned, hasTime) ||
    goals.includes(null) ||
    unplannedGoals.includes(null)
  ) {
    return null;
  }
  return {
    version: version as number,
    unplannedMinutes,
    unplanned,
    goals: goals as AttentionPlannedGoal[],
    unplannedGoals: unplannedGoals as AttentionGoal[],
  };
}

/** The attention body as the tab draws it, `null` when it is not the shape the api promises. */
export function toWeekAttention(body: unknown): WeekAttention | null {
  if (!isRecord(body) || !isCount(body.trackedMinutes)) return null;
  const trackedMinutes = body.trackedMinutes;
  if (body.original === null && body.current === null) {
    return { trackedMinutes, original: null, current: null };
  }
  const hasTime = trackedMinutes > 0;
  const original = toVersion(body.original, hasTime);
  const current = toVersion(body.current, hasTime);
  return original && current ? { trackedMinutes, original, current } : null;
}

/**
 * The plan of a week beside its recorded time, the shares as the api states them. Never throws,
 * never retries, never logs (AGENTS.md §7).
 */
export async function getWeekAttention(week: string): Promise<Result<WeekAttention>> {
  try {
    const token = await getLiveAccessToken();
    if (!token.ok) return token;

    const response = await fetch(
      `${parseApiBaseUrl(process.env)}${ATTENTION_PATH.replace('{week}', encodeURIComponent(week))}`,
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
    const attention = toWeekAttention(await response.json());
    return attention ? { ok: true, data: attention } : unexpectedFailure;
  } catch {
    return unexpectedFailure;
  }
}
