import { bffErrorCode } from '@/lib/utils/bff-error-code';
import { goalRefusalsOf } from '../utils/goal-refusals-of';
import { GOAL_REFUSAL_STATE, WEEK_REFUSAL_TEXT } from '../constants';
import type { ConfirmPlanBody, ConfirmPlanOutcome, WeekRefusal } from '../types';

function isWeekRefusal(code: unknown): code is WeekRefusal {
  return typeof code === 'string' && Object.hasOwn(WEEK_REFUSAL_TEXT, code);
}

/** Returns every failure as a value, so `mutateAsync` never rejects; only the outcome differs. */
export async function postConfirmPlan(
  week: string,
  body: ConfirmPlanBody,
  redirectIfEnded: (body: unknown) => boolean,
): Promise<ConfirmPlanOutcome> {
  try {
    const response = await fetch(`/api/focus/plans/${encodeURIComponent(week)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (response.status === 201) return { kind: 'confirmed' };
    const json: unknown = await response.json().catch(() => null);
    if (response.status === 401 && redirectIfEnded(json)) return { kind: 'session_ended' };
    const code = bffErrorCode(json);
    if (response.status === 409 && code === 'stale_write') return { kind: 'plan_exists' };
    if (
      response.status === 409 &&
      typeof code === 'string' &&
      Object.hasOwn(GOAL_REFUSAL_STATE, code)
    ) {
      const goals = goalRefusalsOf(json, body);
      if (goals) return { kind: 'goals_refused', goals };
    }
    return isWeekRefusal(code) ? { kind: 'week_refused', reason: code } : { kind: 'failed' };
  } catch {
    return { kind: 'failed' };
  }
}
