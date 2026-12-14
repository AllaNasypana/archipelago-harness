import 'server-only';
import type { ContributionListItemDto, ListContributionsData } from '@archipelago/api-client';
import { API_TIMEOUT_MS, parseApiBaseUrl } from './config';
import { apiFailure, unexpectedFailure } from './errors';
import { getLiveAccessToken } from './live-access-token';
import type { Result } from './types';

const CONTRIBUTIONS_PATH = '/api/v1/contributions' satisfies ListContributionsData['url'];
const PAGE_SIZE = 25;

/** The fields the List shows and Edit needs: `version`, the `archived` and `completed` flags. */
export type ContributionRow = Pick<
  ContributionListItemDto,
  'id' | 'date' | 'durationMinutes' | 'note' | 'weekFinalized' | 'version'
> & {
  goal: { id: string; name: string; archived: boolean; completed: boolean };
  project: { id: string; name: string; archived: boolean };
};
export type ContributionPage = { items: ContributionRow[]; nextCursor: string | null };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function toRow(item: unknown): ContributionRow | null {
  if (!isRecord(item)) return null;
  const { id, date, durationMinutes, note, weekFinalized, version, goal, project } = item;
  if (!isRecord(goal) || !isRecord(project)) return null;
  if (
    typeof id !== 'string' ||
    typeof date !== 'string' ||
    typeof durationMinutes !== 'number' ||
    (typeof note !== 'string' && note !== null) ||
    typeof weekFinalized !== 'boolean' ||
    typeof version !== 'number' ||
    typeof goal.id !== 'string' ||
    typeof goal.name !== 'string' ||
    typeof goal.archived !== 'boolean' ||
    typeof goal.completed !== 'boolean' ||
    typeof project.id !== 'string' ||
    typeof project.name !== 'string' ||
    typeof project.archived !== 'boolean'
  ) {
    return null;
  }
  return {
    id,
    date,
    durationMinutes,
    note,
    weekFinalized,
    version,
    goal: { id: goal.id, name: goal.name, archived: goal.archived, completed: goal.completed },
    project: { id: project.id, name: project.name, archived: project.archived },
  };
}

function toPage(body: unknown): ContributionPage | null {
  if (!isRecord(body)) return null;
  const { items, nextCursor } = body;
  if (!Array.isArray(items) || (typeof nextCursor !== 'string' && nextCursor !== null)) return null;
  const rows = items.map(toRow);
  return rows.every((row) => row !== null) ? { items: rows, nextCursor } : null;
}

export type ContributionPageQuery = {
  cursor?: string;
  from?: string;
  to?: string;
  projectId?: string;
  goalId?: string;
};

const QUERY_KEYS = ['cursor', 'from', 'to', 'projectId', 'goalId'] as const;

/**
 * One page of Contributions: `limit` is the page size (25 for the List, fixed by its route),
 * `nextCursor` is the caller's to follow (ADR-013), the present filters are sent as they are.
 * Never throws, never retries, never logs (AGENTS.md §7).
 */
export async function listContributionPage(
  query: ContributionPageQuery,
  limit = PAGE_SIZE,
): Promise<Result<ContributionPage>> {
  try {
    const token = await getLiveAccessToken();
    if (!token.ok) return token;

    const params = new URLSearchParams({ limit: String(limit) });
    for (const key of QUERY_KEYS) {
      const value = query[key];
      if (value !== undefined) params.set(key, value);
    }
    const response = await fetch(`${parseApiBaseUrl(process.env)}${CONTRIBUTIONS_PATH}?${params}`, {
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
        fields: [...QUERY_KEYS],
      });
    }
    const page = toPage(await response.json());
    return page ? { ok: true, data: page } : unexpectedFailure;
  } catch {
    return unexpectedFailure;
  }
}
