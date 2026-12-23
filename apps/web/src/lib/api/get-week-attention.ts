import 'server-only';
import type { GetWeekAttentionData } from '@archipelago/api-client';
import { isCount } from './body-checks';
import { API_TIMEOUT_MS, parseApiBaseUrl } from './config';
import { apiFailure, unexpectedFailure } from './errors';
import { isRecord } from './get-weekly-plan';
import { getLiveAccessToken } from './live-access-token';
import type { Result } from './types';
import {
  toVersion,
  type AttentionGoal,
  type AttentionPlannedGoal,
  type VersionAttention,
} from './version-attention';

export type { AttentionGoal, AttentionPlannedGoal, VersionAttention };

const ATTENTION_PATH =
  '/api/v1/analytics/weeks/{week}/attention' satisfies GetWeekAttentionData['url'];

export type WeekAttention = {
  trackedMinutes: number;
  original: VersionAttention | null;
  current: VersionAttention | null;
};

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
