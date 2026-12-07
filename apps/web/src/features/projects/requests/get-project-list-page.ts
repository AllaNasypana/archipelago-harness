import type {
  ProjectListItem,
  ProjectListPage,
  ProjectListPageOutcome,
  ProjectStatusFilter,
} from '../types';

const PRIORITIES: readonly unknown[] = ['P1', 'P2', 'P3'] satisfies ProjectListItem['priority'][];
const STATUSES: readonly unknown[] = ['active', 'archived'] satisfies ProjectListItem['status'][];

function isProjectListItem(item: unknown): item is ProjectListItem {
  if (typeof item !== 'object' || item === null) return false;
  const { id, name, priority, status, goalCount } = item as Record<string, unknown>;
  return (
    typeof id === 'string' &&
    typeof name === 'string' &&
    PRIORITIES.includes(priority) &&
    STATUSES.includes(status) &&
    typeof goalCount === 'number' &&
    Number.isInteger(goalCount) &&
    goalCount >= 0
  );
}

function toPage(body: unknown): ProjectListPage | null {
  if (typeof body !== 'object' || body === null) return null;
  const { items, nextCursor } = body as Record<string, unknown>;
  if (!Array.isArray(items) || !items.every(isProjectListItem)) return null;
  if (typeof nextCursor !== 'string' && nextCursor !== null) return null;
  return { items, nextCursor };
}

/**
 * One page of the Projects List from the same-origin BFF; the failure is a value, so a query
 * function can read it and never rejects. Nothing is retried here (D-03-42).
 */
export async function getProjectListPage(
  status: ProjectStatusFilter,
  cursor: string | null,
  redirectIfEnded: (body: unknown) => boolean,
): Promise<ProjectListPageOutcome> {
  try {
    const params = new URLSearchParams({ status });
    if (cursor !== null) params.set('cursor', cursor);
    const response = await fetch(`/api/projects?${params}`);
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
