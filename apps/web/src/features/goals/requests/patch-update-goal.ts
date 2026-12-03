import type { UpdateGoalOutcome, UpdateGoalValues } from '../types';
import { toUpdateGoalOutcome } from '../utils/to-update-goal-outcome';

/** Returns failures as values, so `mutateAsync` never rejects. */
export async function patchUpdateGoal(
  id: string,
  values: UpdateGoalValues & { version: number },
  redirectIfEnded: (body: unknown) => boolean,
): Promise<UpdateGoalOutcome> {
  try {
    const response = await fetch(`/api/goals/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(values),
    });
    const json: unknown = await response.json().catch(() => null);
    if (response.status === 200) return { kind: 'updated' };
    if (response.status === 401) {
      return redirectIfEnded(json) ? { kind: 'session_ended' } : { kind: 'unexpected' };
    }
    return toUpdateGoalOutcome(json);
  } catch {
    return { kind: 'unexpected' };
  }
}
