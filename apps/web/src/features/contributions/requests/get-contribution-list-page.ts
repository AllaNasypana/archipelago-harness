import type {
  ContributionFilters,
  ContributionListItem,
  ContributionListPage,
  ContributionListPageOutcome,
} from '../types';
import { contributionFilterParams } from '../utils/contribution-filters';

function isContributionListItem(item: unknown): item is ContributionListItem {
  if (typeof item !== 'object' || item === null) return false;
  const { id, date, durationMinutes, note, weekFinalized, goal, project } = item as Record<
    string,
    unknown
  >;
  if (typeof goal !== 'object' || goal === null) return false;
  if (typeof project !== 'object' || project === null) return false;
  const { id: goalId, name: goalName } = goal as Record<string, unknown>;
  const { id: projectId, name: projectName } = project as Record<string, unknown>;
  return (
    typeof id === 'string' &&
    typeof date === 'string' &&
    typeof durationMinutes === 'number' &&
    (typeof note === 'string' || note === null) &&
    typeof weekFinalized === 'boolean' &&
    typeof goalId === 'string' &&
    typeof goalName === 'string' &&
    typeof projectId === 'string' &&
    typeof projectName === 'string'
  );
}

function toPage(body: unknown): ContributionListPage | null {
  if (typeof body !== 'object' || body === null) return null;
  const { items, nextCursor } = body as Record<string, unknown>;
  if (!Array.isArray(items) || !items.every(isContributionListItem)) return null;
  if (typeof nextCursor !== 'string' && nextCursor !== null) return null;
  return { items, nextCursor };
}

/**
 * One page of the Contributions List from the same-origin BFF; the failure is a value, so a query
 * function can read it and never rejects. Nothing is retried here (D-03-42).
 */
export async function getContributionListPage(
  filters: ContributionFilters,
  cursor: string | null,
  redirectIfEnded: (body: unknown) => boolean,
): Promise<ContributionListPageOutcome> {
  try {
    const params = contributionFilterParams(filters);
    if (cursor !== null) params.set('cursor', cursor);
    const query = params.toString();
    const response = await fetch(`/api/contributions${query ? `?${query}` : ''}`);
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
