import type { ProgressEvent, ProgressEventPage, ProgressEventPageOutcome } from '../types';

function isProgressEvent(item: unknown): item is ProgressEvent {
  if (typeof item !== 'object' || item === null) return false;
  const { id, previousProgress, newProgress, note, occurredAt, timeZone, finalized } =
    item as Record<string, unknown>;
  return (
    typeof id === 'string' &&
    typeof previousProgress === 'number' &&
    typeof newProgress === 'number' &&
    (typeof note === 'string' || note === null) &&
    typeof occurredAt === 'string' &&
    typeof timeZone === 'string' &&
    typeof finalized === 'boolean'
  );
}

function toPage(body: unknown): ProgressEventPage | null {
  if (typeof body !== 'object' || body === null) return null;
  const { items, nextCursor, totalCount } = body as Record<string, unknown>;
  if (!Array.isArray(items) || !items.every(isProgressEvent)) return null;
  if (typeof nextCursor !== 'string' && nextCursor !== null) return null;
  if (typeof totalCount !== 'number') return null;
  return { items, nextCursor, totalCount };
}

/**
 * One page of a Goal's Progress History from the same-origin BFF; the failure is a value, so a
 * query function can read it and never rejects. Nothing is retried here (D-03-42).
 */
export async function getGoalProgressEventsPage(
  goalId: string,
  cursor: string | null,
  redirectIfEnded: (body: unknown) => boolean,
): Promise<ProgressEventPageOutcome> {
  try {
    const query = cursor === null ? '' : `?${new URLSearchParams({ cursor })}`;
    const response = await fetch(
      `/api/goals/${encodeURIComponent(goalId)}/progress-events${query}`,
    );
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
