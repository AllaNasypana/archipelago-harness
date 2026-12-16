import { bffErrorCode } from '@/lib/utils/bff-error-code';
import { planRefusalOf } from '../utils/plan-refusal-of';
import type { ConfirmPlanBody, ConfirmPlanOutcome } from '../types';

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
    if (response.status === 409 && bffErrorCode(json) === 'stale_write') {
      return { kind: 'plan_exists' };
    }
    return planRefusalOf(response.status, json, body, redirectIfEnded);
  } catch {
    return { kind: 'failed' };
  }
}
