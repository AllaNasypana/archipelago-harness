import 'server-only';
import type { ListProjectsData } from '@archipelago/api-client';
import { API_TIMEOUT_MS, parseApiBaseUrl } from './config';
import { apiFailure, unexpectedFailure } from './errors';
import { isProjectSummaryBody, type ProjectSummary } from './get-project';
import { getLiveAccessToken } from './live-access-token';
import type { Result } from './types';

const PROJECTS_PATH = '/api/v1/projects' satisfies ListProjectsData['url'];

type StatusFilter = NonNullable<NonNullable<ListProjectsData['query']>['status']>;
type Page = { items: ProjectSummary[]; nextCursor: string | null };

function toPage(body: unknown): Page | null {
  if (typeof body !== 'object' || body === null) return null;
  const { items, nextCursor } = body as Record<string, unknown>;
  if (!Array.isArray(items) || !items.every(isProjectSummaryBody)) return null;
  if (typeof nextCursor !== 'string' && nextCursor !== null) return null;
  return {
    items: items.map(({ id, name, description, priority, status }) => ({
      id,
      name,
      description,
      priority,
      status,
    })),
    nextCursor,
  };
}

async function readPage(
  baseUrl: string,
  token: string,
  status: StatusFilter,
  cursor: string | null,
  fields: string[] = [],
  limit?: number,
): Promise<Result<Page>> {
  const query = new URLSearchParams({ status });
  if (limit !== undefined) query.set('limit', String(limit));
  if (cursor !== null) query.set('cursor', cursor);
  const response = await fetch(`${baseUrl}${PROJECTS_PATH}?${query}`, {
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

/**
 * Every Project of the view in API order, following `nextCursor`; one failed page fails the read.
 * Never throws, never retries, never logs (AGENTS.md §7).
 */
export async function listProjects(status: StatusFilter): Promise<Result<ProjectSummary[]>> {
  try {
    const token = await getLiveAccessToken();
    if (!token.ok) return token;

    const baseUrl = parseApiBaseUrl(process.env);
    const projects: ProjectSummary[] = [];
    let cursor: string | null = null;
    do {
      const page: Result<Page> = await readPage(baseUrl, token.data, status, cursor);
      if (!page.ok) return page;
      projects.push(...page.data.items);
      if (page.data.nextCursor !== null && page.data.nextCursor === cursor)
        return unexpectedFailure;
      cursor = page.data.nextCursor;
    } while (cursor !== null);
    return { ok: true, data: projects };
  } catch {
    return unexpectedFailure;
  }
}

const PAGE_SIZE = 50;

/**
 * One page of the Projects List: `limit=50` is fixed here, `nextCursor` is the caller's to follow
 * (D-03-39). Never throws, never retries, never logs (AGENTS.md §7).
 */
export async function listProjectPage(
  status: StatusFilter,
  cursor?: string,
): Promise<Result<Page>> {
  try {
    const token = await getLiveAccessToken();
    if (!token.ok) return token;

    return await readPage(
      parseApiBaseUrl(process.env),
      token.data,
      status,
      cursor ?? null,
      ['cursor'],
      PAGE_SIZE,
    );
  } catch {
    return unexpectedFailure;
  }
}
