import type { GoalListFilters, GoalListItem, GoalListPage, GoalListPageOutcome } from '../types';
import { goalListSearchParams } from '../utils/goal-list-href';

const PRIORITIES: readonly unknown[] = ['P1', 'P2', 'P3'] satisfies GoalListItem['priority'][];
const STATUSES: readonly unknown[] = ['active', 'completed'] satisfies GoalListItem['status'][];

function isGoalListItem(item: unknown): item is GoalListItem {
  if (typeof item !== 'object' || item === null) return false;
  const { id, name, priority, status, archived, progress, project } = item as Record<
    string,
    unknown
  >;
  if (typeof project !== 'object' || project === null) return false;
  const { name: projectName, archived: projectArchived } = project as Record<string, unknown>;
  return (
    typeof id === 'string' &&
    typeof name === 'string' &&
    PRIORITIES.includes(priority) &&
    STATUSES.includes(status) &&
    typeof archived === 'boolean' &&
    typeof progress === 'number' &&
    typeof projectName === 'string' &&
    typeof projectArchived === 'boolean'
  );
}

function toPage(body: unknown): GoalListPage | null {
  if (typeof body !== 'object' || body === null) return null;
  const { items, nextCursor } = body as Record<string, unknown>;
  if (!Array.isArray(items) || !items.every(isGoalListItem)) return null;
  if (typeof nextCursor !== 'string' && nextCursor !== null) return null;
  return { items, nextCursor };
}

/**
 * One page of the Goals List from the same-origin BFF; the failure is a value, so a query function
 * can read it and never rejects. Nothing is retried here (D-03-42).
 */
export async function getGoalListPage(
  filters: GoalListFilters,
  cursor: string | null,
  redirectIfEnded: (body: unknown) => boolean,
): Promise<GoalListPageOutcome> {
  try {
    const params = goalListSearchParams(filters);
    if (cursor !== null) params.set('cursor', cursor);
    const query = params.toString();
    const response = await fetch(query ? `/api/goals?${query}` : '/api/goals');
    const body: unknown = await response.json().catch(() => null);
    if (response.status === 200) {
      const page = toPage(body);
      return page ? { kind: 'page', page } : { kind: 'failed' };
    }
    if (response.status === 401 && redirectIfEnded(body)) return { kind: 'session_ended' };
    return { kind: 'failed' };
  } catch {
    return { kind: 'failed' };
  }
}
