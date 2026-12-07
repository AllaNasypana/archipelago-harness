import 'server-only';
import type { ListGoalsData } from '@archipelago/api-client';
import { API_TIMEOUT_MS, parseApiBaseUrl } from './config';
import { apiFailure, unexpectedFailure } from './errors';
import { isGoalBody, type Goal } from './get-goal';
import { getLiveAccessToken } from './live-access-token';
import type { Result } from './types';

const GOALS_PATH = '/api/v1/goals' satisfies ListGoalsData['url'];

type Query = { view: View; status?: Status; projectId?: string; priority?: '1' | '2' | '3' };
type View = NonNullable<NonNullable<ListGoalsData['query']>['view']>;
type Status = NonNullable<NonNullable<ListGoalsData['query']>['status']>;
type Page = { items: Goal[]; nextCursor: string | null };

/** Only the known filters, so an unknown key or an absent filter never reaches the api. */
function toParams({ view, status, projectId, priority }: Query): URLSearchParams {
  const params = new URLSearchParams({ view });
  if (status) params.set('status', status);
  if (projectId) params.set('projectId', projectId);
  if (priority) params.set('priority', `P${priority}`);
  return params;
}

function toGoal({
  id,
  name,
  description,
  priority,
  status,
  archived,
  progress,
  deadline,
  version,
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
    version,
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
  params: URLSearchParams,
  fields: string[] = [],
): Promise<Result<Page>> {
  const response = await fetch(`${baseUrl}${GOALS_PATH}?${params}`, {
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
      fields,
    });
  }
  const page = toPage(await response.json());
  return page ? { ok: true, data: page } : unexpectedFailure;
}

/** Whether the Workspace has any Goal, archived included: one `view=all&limit=1` page. */
export async function hasAnyGoal(): Promise<Result<boolean>> {
  try {
    const token = await getLiveAccessToken();
    if (!token.ok) return token;

    const page = await readPage(
      parseApiBaseUrl(process.env),
      token.data,
      new URLSearchParams({ view: 'all', limit: '1' }),
    );
    return page.ok ? { ok: true, data: page.data.items.length > 0 } : page;
  } catch {
    return unexpectedFailure;
  }
}

/**
 * Every Goal of the view and filters in API order, following `nextCursor`; one failed page fails the read.
 * Never throws, never retries, never logs (AGENTS.md §7).
 */
export async function listGoals(query: Query): Promise<Result<Goal[]>> {
  try {
    const token = await getLiveAccessToken();
    if (!token.ok) return token;

    const baseUrl = parseApiBaseUrl(process.env);
    const goals: Goal[] = [];
    let cursor: string | null = null;
    do {
      const params = toParams(query);
      if (cursor !== null) params.set('cursor', cursor);
      const page: Result<Page> = await readPage(baseUrl, token.data, params);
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

const PAGE_SIZE = 50;

/**
 * One page of the Goals List: `limit=50` is fixed here, `nextCursor` is the caller's to follow
 * (D-03-39). Never throws, never retries, never logs (AGENTS.md §7).
 */
export async function listGoalPage(query: Query, cursor?: string): Promise<Result<Page>> {
  try {
    const token = await getLiveAccessToken();
    if (!token.ok) return token;

    const params = toParams(query);
    params.set('limit', String(PAGE_SIZE));
    if (cursor !== undefined) params.set('cursor', cursor);
    return await readPage(parseApiBaseUrl(process.env), token.data, params, ['cursor']);
  } catch {
    return unexpectedFailure;
  }
}
