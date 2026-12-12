import 'server-only';
import type {
  GoalProgressEventResponseDto,
  ListGoalProgressEventsData,
} from '@archipelago/api-client';
import { API_TIMEOUT_MS, parseApiBaseUrl } from './config';
import { apiFailure, unexpectedFailure } from './errors';
import { getLiveAccessToken } from './live-access-token';
import type { Result } from './types';

const PAGE_SIZE = 10;

/** The fields the Progress History shows; `weekStart` is dropped. */
export type ProgressEventRow = Omit<GoalProgressEventResponseDto, 'weekStart'>;
export type ProgressEventsPage = {
  items: ProgressEventRow[];
  nextCursor: string | null;
  totalCount: number;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function toRow(item: unknown): ProgressEventRow | null {
  if (!isRecord(item)) return null;
  const { id, previousProgress, newProgress, note, occurredAt, timeZone, finalized } = item;
  if (
    typeof id !== 'string' ||
    typeof previousProgress !== 'number' ||
    typeof newProgress !== 'number' ||
    (typeof note !== 'string' && note !== null) ||
    typeof occurredAt !== 'string' ||
    typeof timeZone !== 'string' ||
    typeof finalized !== 'boolean'
  ) {
    return null;
  }
  return { id, previousProgress, newProgress, note, occurredAt, timeZone, finalized };
}

function toPage(body: unknown): ProgressEventsPage | null {
  if (!isRecord(body)) return null;
  const { items, nextCursor, totalCount } = body;
  if (!Array.isArray(items) || typeof totalCount !== 'number') return null;
  if (typeof nextCursor !== 'string' && nextCursor !== null) return null;
  const rows = items.map(toRow);
  return rows.every((row) => row !== null) ? { items: rows, nextCursor, totalCount } : null;
}

/**
 * One page (10) of a Goal's Progress Events, newest first; `nextCursor` is the caller's to follow
 * (ADR-013). Never throws, never retries, never logs (AGENTS.md §7).
 */
export async function listGoalProgressEvents(
  goalId: string,
  cursor?: string,
): Promise<Result<ProgressEventsPage>> {
  try {
    const token = await getLiveAccessToken();
    if (!token.ok) return token;

    const path = '/api/v1/goals/{id}/progress-events' satisfies ListGoalProgressEventsData['url'];
    const params = new URLSearchParams({ limit: String(PAGE_SIZE) });
    if (cursor !== undefined) params.set('cursor', cursor);
    const url = `${parseApiBaseUrl(process.env)}${path.replace('{id}', encodeURIComponent(goalId))}`;
    const response = await fetch(`${url}?${params}`, {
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
