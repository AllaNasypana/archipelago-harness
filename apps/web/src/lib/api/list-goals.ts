import 'server-only';
import type { ListGoalsData } from '@archipelago/api-client';
import { API_TIMEOUT_MS, parseApiBaseUrl } from './config';
import { apiFailure, unexpectedFailure } from './errors';
import { isGoalBody, type Goal } from './get-goal';
import { getLiveAccessToken } from './live-access-token';
import type { Result } from './types';

const GOALS_PATH = '/api/v1/goals' satisfies ListGoalsData['url'];

type Page = { items: Goal[]; nextCursor: string | null };

function toGoal({
  id,
  name,
  description,
  priority,
  status,
  archived,
  progress,
  deadline,
  project,
}: Goal): Goal {
  return {
    id,
    name,
    description,
    priority,
    status,
    archived,
    progress,
    deadline,
    project: { id: project.id, name: project.name, archived: project.archived },
  };
}

function toPage(body: unknown): Page | null {
  if (typeof body !== 'object' || body === null) return null;
  const { items, nextCursor } = body as Record<string, unknown>;
  if (!Array.isArray(items) || !items.every(isGoalBody)) return null;
  if (typeof nextCursor !== 'string' && nextCursor !== null) return null;
  return { items: items.map(toGoal), nextCursor };
}

async function readPage(
  baseUrl: string,
  token: string,
  cursor: string | null,
): Promise<Result<Page>> {
  const query = cursor === null ? '' : `?${new URLSearchParams({ cursor })}`;
  const response = await fetch(`${baseUrl}${GOALS_PATH}${query}`, {
    method: 'GET',
    headers: { Authorization: `Bearer ${token}` },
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
  const page = toPage(await response.json());
  return page ? { ok: true, data: page } : unexpectedFailure;
}

/**
 * Every Goal of the default view in API order, following `nextCursor`; one failed page fails the read.
 * Never throws, never retries, never logs (AGENTS.md §7).
 */
export async function listGoals(): Promise<Result<Goal[]>> {
  try {
    const token = await getLiveAccessToken();
    if (!token.ok) return token;

    const baseUrl = parseApiBaseUrl(process.env);
    const goals: Goal[] = [];
    let cursor: string | null = null;
    do {
      const page: Result<Page> = await readPage(baseUrl, token.data, cursor);
      if (!page.ok) return page;
      goals.push(...page.data.items);
      if (page.data.nextCursor !== null && page.data.nextCursor === cursor)
        return unexpectedFailure;
      cursor = page.data.nextCursor;
    } while (cursor !== null);
    return { ok: true, data: goals };
  } catch {
    return unexpectedFailure;
  }
}
