import { isDateShape } from '@/lib/utils/is-date-shape';
import type { GoalImpact, GoalImpactKind, GoalImpactOutcome } from '../types';

function toImpact(body: unknown, kind: GoalImpactKind): GoalImpact | null {
  if (typeof body !== 'object' || body === null) return null;
  const { weeks, staysInCurrentWeek } = body as Record<string, unknown>;
  if (!Array.isArray(weeks)) return null;
  for (const week of weeks as unknown[]) {
    if (typeof week !== 'object' || week === null) return null;
    const { weekStart, weekEnd } = week as Record<string, unknown>;
    if (!isDateShape(weekStart) || !isDateShape(weekEnd)) return null;
  }
  if (kind === 'archive') return { weeks: weeks as GoalImpact['weeks'], staysInCurrentWeek: false };
  if (typeof staysInCurrentWeek !== 'boolean') return null;
  return { weeks: weeks as GoalImpact['weeks'], staysInCurrentWeek };
}

/**
 * The Weeks a Goal action leaves needing a review, from the same-origin BFF; the failure is a
 * value, so a query function can read it and never rejects. Nothing is retried here (D-03-42).
 */
export async function getGoalImpact(
  goalId: string,
  kind: GoalImpactKind,
  redirectIfEnded: (body: unknown) => boolean,
): Promise<GoalImpactOutcome> {
  try {
    const response = await fetch(`/api/focus/impact/goal-${kind}/${encodeURIComponent(goalId)}`);
    const body: unknown = await response.json().catch(() => null);
    if (response.status === 200) {
      const impact = toImpact(body, kind);
      return impact ? { kind: 'impact', impact } : { kind: 'failed' };
    }
    if (response.status === 401 && redirectIfEnded(body)) return { kind: 'session_ended' };
    return { kind: 'failed' };
  } catch {
    return { kind: 'failed' };
  }
}
