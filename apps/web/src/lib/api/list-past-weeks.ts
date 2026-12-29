import 'server-only';
import type {
  ListPastWeeksData,
  PastWeekPageResponseDto,
  PastWeekResponseDto,
} from '@archipelago/api-client';
import { API_TIMEOUT_MS, parseApiBaseUrl } from './config';
import { apiFailure, unexpectedFailure } from './errors';
import { isRecord } from './get-weekly-plan';
import { getLiveAccessToken } from './live-access-token';
import type { Result } from './types';

const PAGE_SIZE = 25;

/** One past week with only its fields, `null` for another shape. */
export function toWeek(item: unknown): PastWeekResponseDto | null {
  if (!isRecord(item)) return null;
  const { weekStart, weekEnd, timeZone, status, finalizedAt } = item;
  if (
    typeof weekStart !== 'string' ||
    typeof weekEnd !== 'string' ||
    typeof timeZone !== 'string' ||
    (status !== 'pending' && status !== 'finalized') ||
    (typeof finalizedAt !== 'string' && finalizedAt !== null)
  ) {
    return null;
  }
  return { weekStart, weekEnd, timeZone, status, finalizedAt };
}

function toPage(body: unknown): PastWeekPageResponseDto | null {
  if (!isRecord(body)) return null;
  const { items, nextCursor, firstWeekEnd } = body;
  if (!Array.isArray(items) || typeof firstWeekEnd !== 'string') return null;
  if (typeof nextCursor !== 'string' && nextCursor !== null) return null;
  const weeks = items.map(toWeek);
  return weeks.every((week) => week !== null) ? { items: weeks, nextCursor, firstWeekEnd } : null;
}

/**
 * One page (25) of the past weeks, newest first; `nextCursor` is the caller's to follow (ADR-013).
 * Never throws, never retries, never logs (AGENTS.md §7).
 */
export async function listPastWeeks(cursor?: string): Promise<Result<PastWeekPageResponseDto>> {
  try {
    const token = await getLiveAccessToken();
    if (!token.ok) return token;

    const path = '/api/v1/reflections/weeks' satisfies ListPastWeeksData['url'];
    const params = new URLSearchParams({ limit: String(PAGE_SIZE) });
    if (cursor !== undefined) params.set('cursor', cursor);
    const response = await fetch(`${parseApiBaseUrl(process.env)}${path}?${params}`, {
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
        fields: ['cursor'],
      });
    }
    const page = toPage(await response.json());
    return page ? { ok: true, data: page } : unexpectedFailure;
  } catch {
    return unexpectedFailure;
  }
}
