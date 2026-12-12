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
    if (response.status === 401) {
      const json: unknown = await response.json().catch(() => null);
      if (redirectIfEnded(json)) return { kind: 'session_ended' };
    }
    return { kind: 'unexpected' };
  } catch {
    return { kind: 'unexpected' };
  }
}
