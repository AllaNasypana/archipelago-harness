import { toUpdateGoalProgressOutcome } from '../utils/to-update-goal-progress-outcome';
import type { UpdateGoalProgressBody, UpdateGoalProgressOutcome } from '../types';

/** Returns failures as values, so `mutateAsync` never rejects; only a session end differs (C1). */
export async function patchUpdateGoalProgress(
  id: string,
  body: UpdateGoalProgressBody,
  redirectIfEnded: (body: unknown) => boolean,
): Promise<UpdateGoalProgressOutcome> {
  try {
    const response = await fetch(`/api/goals/${encodeURIComponent(id)}/progress`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (response.status === 200) return { kind: 'updated' };
    const json: unknown = await response.json().catch(() => null);
    if (response.status === 401 && redirectIfEnded(json)) return { kind: 'session_ended' };
    return toUpdateGoalProgressOutcome(json);
  } catch {
    return { kind: 'unexpected' };
  }
}
