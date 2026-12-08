import 'server-only';
import type { GetTodayData } from '@archipelago/api-client';
import { API_TIMEOUT_MS, parseApiBaseUrl } from './config';
import { apiFailure, unexpectedFailure } from './errors';
import { getLiveAccessToken } from './live-access-token';
import type { Result } from './types';

const TODAY_PATH = '/api/v1/weeks/today' satisfies GetTodayData['url'];
const DATE_SHAPE = /^\d{4}-\d{2}-\d{2}$/;

export type Today = { today: string; weekStart: string; weekEnd: string };

function isDate(value: unknown): value is string {
  return typeof value === 'string' && DATE_SHAPE.test(value);
}

function toToday(body: unknown): Today | null {
  if (typeof body !== 'object' || body === null) return null;
  const { today, weekStart, weekEnd } = body as Record<string, unknown>;
  return isDate(today) && isDate(weekStart) && isDate(weekEnd)
    ? { today, weekStart, weekEnd }
    : null;
}

/**
 * Today and the current week as the api states them (D-04-08); the web computes no date.
 * Never throws, never retries, never logs (AGENTS.md §7).
 */
export async function getToday(): Promise<Result<Today>> {
  try {
    const token = await getLiveAccessToken();
    if (!token.ok) return token;

    const response = await fetch(`${parseApiBaseUrl(process.env)}${TODAY_PATH}`, {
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
        fields: [],
      });
    }
    const today = toToday(await response.json());
    return today ? { ok: true, data: today } : unexpectedFailure;
  } catch {
    return unexpectedFailure;
  }
}
