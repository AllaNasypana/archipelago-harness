import type { GoalTransition, GoalTransitionOutcome } from '../types';

const PROJECT_ARCHIVED = 'project_archived';

/** Returns failures as values, so `mutateAsync` never rejects. The request has no body. */
export async function postGoalTransition(
  id: string,
  action: GoalTransition,
  redirectIfEnded: (body: unknown) => boolean,
): Promise<GoalTransitionOutcome> {
  try {
    const response = await fetch(`/api/goals/${encodeURIComponent(id)}/${action}`, {
      method: 'POST',
    });
    if (response.status === 200) return { kind: 'done' };
    if (response.status === 401) {
      const json: unknown = await response.json().catch(() => null);
      return redirectIfEnded(json) ? { kind: 'session_ended' } : { kind: 'unexpected' };
    }
    if (response.status === 409) {
      const json = (await response.json().catch(() => null)) as { code?: unknown } | null;
      if (json?.code === PROJECT_ARCHIVED) return { kind: 'project_archived' };
    }
    return { kind: 'unexpected' };
  } catch {
    return { kind: 'unexpected' };
  }
}
