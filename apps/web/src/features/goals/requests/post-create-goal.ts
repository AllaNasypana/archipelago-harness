import type { CreatedGoal } from '@/types/goal';
import type { CreateGoalOutcome, CreateGoalValues } from '../types';
import { toCreateGoalOutcome } from '../utils/to-create-goal-outcome';

function createdGoal(body: unknown): CreatedGoal | null {
  if (typeof body !== 'object' || body === null) return null;
  const { id, projectId, name } = body as Record<string, unknown>;
  return typeof id === 'string' && typeof projectId === 'string' && typeof name === 'string'
    ? { id, projectId, name }
    : null;
}

/** Returns failures as values, so `mutateAsync` never rejects. */
export async function postCreateGoal(
  values: CreateGoalValues,
  redirectIfEnded: (body: unknown) => boolean,
): Promise<CreateGoalOutcome> {
  try {
    const response = await fetch('/api/goals', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(values),
    });
    const json: unknown = await response.json().catch(() => null);
    if (response.status === 201) {
      const goal = createdGoal(json);
      return goal ? { kind: 'created', goal } : { kind: 'unexpected' };
    }
    if (response.status === 401) {
      return redirectIfEnded(json) ? { kind: 'session_ended' } : { kind: 'unexpected' };
    }
    return toCreateGoalOutcome(json);
  } catch {
    return { kind: 'unexpected' };
  }
}
