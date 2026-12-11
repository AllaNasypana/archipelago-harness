import type { WeekOfOutcome } from '../types';
import { isDateShape } from '@/lib/utils/is-date-shape';

function toWeek(body: unknown): { weekStart: string; weekEnd: string } | null {
  if (typeof body !== 'object' || body === null) return null;
  const { weekStart, weekEnd } = body as Record<string, unknown>;
  return isDateShape(weekStart) && isDateShape(weekEnd) ? { weekStart, weekEnd } : null;
}

/**
 * The week of a Date from the same-origin BFF. Every failure, `session_*` included, is `failed`:
 * it never redirects, never retries and never rejects (ADR-014).
 */
export async function getWeekOfDate(date: string): Promise<WeekOfOutcome> {
  try {
    const response = await fetch(`/api/weeks/of?date=${encodeURIComponent(date)}`);
    if (response.status !== 200) return { kind: 'failed' };
    const week = toWeek(await response.json().catch(() => null));
    return week ? { kind: 'week', week } : { kind: 'failed' };
  } catch {
    return { kind: 'failed' };
  }
}
