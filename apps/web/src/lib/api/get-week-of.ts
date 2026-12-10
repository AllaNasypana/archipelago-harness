import 'server-only';
import type { GetWeekOfDateData } from '@archipelago/api-client';
import { API_TIMEOUT_MS, parseApiBaseUrl } from './config';
import { apiFailure, unexpectedFailure } from './errors';
import { getLiveAccessToken } from './live-access-token';
import type { Result } from './types';

const WEEK_OF_PATH = '/api/v1/weeks/of' satisfies GetWeekOfDateData['url'];
const DATE_SHAPE = /^\d{4}-\d{2}-\d{2}$/;

function isDate(value: unknown): value is string {
  return typeof value === 'string' && DATE_SHAPE.test(value);
}

function toWeek(body: unknown): { weekStart: string; weekEnd: string } | null {
  if (typeof body !== 'object' || body === null) return null;
  const { weekStart, weekEnd } = body as Record<string, unknown>;
  return isDate(weekStart) && isDate(weekEnd) ? { weekStart, weekEnd } : null;
}

/**
 * The Monday–Sunday week of a date as the api states it (ADR-014 → Web); the web computes no week.
 * Never throws, never retries, never logs (AGENTS.md §7).
 */
export async function getWeekOf(
  date: string,
): Promise<Result<{ weekStart: string; weekEnd: string }>> {
  try {
    const token = await getLiveAccessToken();
    if (!token.ok) return token;

    const response = await fetch(
      `${parseApiBaseUrl(process.env)}${WEEK_OF_PATH}?date=${encodeURIComponent(date)}`,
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
          [400, 'validation_failed'],
          [401, 'session_invalid'],
          [401, 'session_expired'],
        ],
        fields: ['date'],
      });
    }
    const week = toWeek(await response.json());
    return week ? { ok: true, data: week } : unexpectedFailure;
  } catch {
    return unexpectedFailure;
  }
}
