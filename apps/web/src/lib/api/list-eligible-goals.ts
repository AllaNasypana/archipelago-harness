import 'server-only';
import type { ListEligibleGoalsData } from '@archipelago/api-client';
import { API_TIMEOUT_MS, parseApiBaseUrl } from './config';
import { apiFailure, unexpectedFailure } from './errors';
import { getLiveAccessToken } from './live-access-token';
import type { Result } from './types';

const ELIGIBLE_GOALS_PATH = '/api/v1/focus/eligible-goals' satisfies ListEligibleGoalsData['url'];

export type EligibleGoal = { goalId: string; name: string; projectId: string; projectName: string };
type Page = { items: EligibleGoal[]; nextCursor: string | null };

function toItem(value: unknown): EligibleGoal | null {
  if (typeof value !== 'object' || value === null) return null;
  const { goalId, name, project } = value as Record<string, unknown>;
  if (typeof goalId !== 'string' || typeof name !== 'string') return null;
  if (typeof project !== 'object' || project === null) return null;
  const { id: projectId, name: projectName } = project as Record<string, unknown>;
  if (typeof projectId !== 'string' || typeof projectName !== 'string') return null;
  return { goalId, name, projectId, projectName };
}

function toPage(body: unknown): Page | null {
  if (typeof body !== 'object' || body === null) return null;
  const { items, nextCursor } = body as Record<string, unknown>;
  if (!Array.isArray(items)) return null;
  if (typeof nextCursor !== 'string' && nextCursor !== null) return null;
  const goals = items.map(toItem);
  return goals.every((goal) => goal !== null) ? { items: goals, nextCursor } : null;
}

async function readPage(
  baseUrl: string,
  token: string,
  cursor: string | null,
): Promise<Result<Page>> {
  const query = cursor === null ? '' : `?${new URLSearchParams({ cursor })}`;
  const response = await fetch(`${baseUrl}${ELIGIBLE_GOALS_PATH}${query}`, {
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
 * Every Goal a plan may take in API order, following `nextCursor` (ADR-013); one failed page fails
 * the read. Never throws, never retries, never logs (AGENTS.md §7).
 */
export async function listEligibleGoals(): Promise<Result<EligibleGoal[]>> {
  try {
    const token = await getLiveAccessToken();
    if (!token.ok) return token;

    const baseUrl = parseApiBaseUrl(process.env);
    const goals: EligibleGoal[] = [];
    let cursor: string | null = null;
    do {
      const page: Result<Page> = await readPage(baseUrl, token.data, cursor);
      if (!page.ok) return page;
      goals.push(...page.data.items);
      if (page.data.nextCursor !== null && page.data.nextCursor === cursor) {
        return unexpectedFailure;
      }
      cursor = page.data.nextCursor;
    } while (cursor !== null);
    return { ok: true, data: goals };
  } catch {
    return unexpectedFailure;
  }
}
