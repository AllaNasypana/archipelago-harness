import type { ContributionListItem, LatestContributionsOutcome } from '../types';

function isProject(value: unknown): boolean {
  if (typeof value !== 'object' || value === null) return false;
  const { id, name, archived } = value as Record<string, unknown>;
  return typeof id === 'string' && typeof name === 'string' && typeof archived === 'boolean';
}

function isGoal(value: unknown): boolean {
  return isProject(value) && typeof (value as Record<string, unknown>).completed === 'boolean';
}

function isEntry(value: unknown): value is ContributionListItem {
  if (typeof value !== 'object' || value === null) return false;
  const entry = value as Record<string, unknown>;
  return (
    typeof entry.id === 'string' &&
    typeof entry.date === 'string' &&
    typeof entry.durationMinutes === 'number' &&
    (typeof entry.note === 'string' || entry.note === null) &&
    typeof entry.version === 'number' &&
    typeof entry.weekFinalized === 'boolean' &&
    isGoal(entry.goal) &&
    isProject(entry.project)
  );
}

function toItems(body: unknown): ContributionListItem[] | null {
  if (typeof body !== 'object' || body === null) return null;
  const { items } = body as Record<string, unknown>;
  return Array.isArray(items) && items.every(isEntry) ? items : null;
}

/**
 * The newest Contributions of a Goal from the same-origin BFF; the failure is a value and nothing
 * is retried (D-03-42).
 */
export async function getLatestContributions(
  { goalId, to }: { goalId: string; to: string },
  redirectIfEnded: (body: unknown) => boolean,
): Promise<LatestContributionsOutcome> {
  try {
    const query = new URLSearchParams({ goalId, to });
    const response = await fetch(`/api/contributions/latest?${query}`);
    const body: unknown = await response.json().catch(() => null);
    if (response.status === 200) {
      const items = toItems(body);
      return items ? { kind: 'items', items } : { kind: 'failed' };
    }
    if (response.status === 401 && redirectIfEnded(body)) return { kind: 'session_ended' };
    return { kind: 'failed' };
  } catch {
    return { kind: 'failed' };
  }
}
