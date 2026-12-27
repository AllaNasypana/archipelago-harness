import type { PastWeek, PastWeekPage, PastWeekPageOutcome } from '../types';

function isPastWeek(item: unknown): item is PastWeek {
  if (typeof item !== 'object' || item === null) return false;
  const { weekStart, weekEnd, timeZone, status, finalizedAt } = item as Record<string, unknown>;
  return (
    typeof weekStart === 'string' &&
    typeof weekEnd === 'string' &&
    typeof timeZone === 'string' &&
    (status === 'pending' || status === 'finalized') &&
    (typeof finalizedAt === 'string' || finalizedAt === null)
  );
}

function toPage(body: unknown): PastWeekPage | null {
  if (typeof body !== 'object' || body === null) return null;
  const { items, nextCursor, firstWeekEnd } = body as Record<string, unknown>;
  if (!Array.isArray(items) || !items.every(isPastWeek)) return null;
  if (typeof nextCursor !== 'string' && nextCursor !== null) return null;
  if (typeof firstWeekEnd !== 'string') return null;
  return { items, nextCursor, firstWeekEnd };
}

/**
 * One page of the past weeks from the same-origin BFF; the failure is a value, so a query function
 * can read it and never rejects. Nothing is retried here.
 */
export async function getPastWeeksPage(
  cursor: string | null,
  redirectIfEnded: (body: unknown) => boolean,
): Promise<PastWeekPageOutcome> {
  try {
    const query = cursor === null ? '' : `?${new URLSearchParams({ cursor })}`;
    const response = await fetch(`/api/reflections/weeks${query}`);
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
