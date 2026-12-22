import { bffErrorCode } from '@/lib/utils/bff-error-code';
import { planRefusalOf } from '../utils/plan-refusal-of';
import type { SavePlanBody, SavePlanOutcome } from '../types';

/** Returns every failure as a value, so `mutateAsync` never rejects; only the outcome differs. */
export async function putSavePlan(
  week: string,
  body: SavePlanBody,
  redirectIfEnded: (body: unknown) => boolean,
): Promise<SavePlanOutcome> {
  try {
    const response = await fetch(`/api/focus/plans/${encodeURIComponent(week)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (response.status === 200) return { kind: 'saved' };
    const json: unknown = await response.json().catch(() => null);
    if (response.status === 409 && bffErrorCode(json) === 'stale_write') return { kind: 'stale' };
    return planRefusalOf(response.status, json, body, redirectIfEnded);
  } catch {
    return { kind: 'failed' };
  }
}
