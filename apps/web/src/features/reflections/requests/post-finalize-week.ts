import { bffErrorCode } from '@/lib/utils/bff-error-code';
import type { FinalizeWeekBody, FinalizeWeekOutcome } from '../types';

/** Finalizes a week through the BFF. The failure is a value; nothing is retried here. */
export async function postFinalizeWeek(
  week: string,
  body: FinalizeWeekBody,
  redirectIfEnded: (body: unknown) => boolean,
): Promise<FinalizeWeekOutcome> {
  try {
    const response = await fetch(`/api/reflections/weeks/${week}/finalize`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (response.status === 204) return { kind: 'finalized' };
    const answer: unknown = await response.json().catch(() => null);
    if (response.status === 401 && redirectIfEnded(answer)) return { kind: 'session_ended' };
    return { kind: bffErrorCode(answer) === 'week_review_changed' ? 'refused' : 'failed' };
  } catch {
    return { kind: 'failed' };
  }
}
