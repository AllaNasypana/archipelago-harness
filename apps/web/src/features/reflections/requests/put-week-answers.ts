import { bffErrorCode } from '@/lib/utils/bff-error-code';
import type { PutAnswersOutcome, WeekAnswers } from '../types';

/**
 * Saves the three answers of a week. `keepalive` lets a save sent on leaving reach the server. The
 * failure is a value; nothing is retried here.
 */
export async function putWeekAnswers(
  week: string,
  body: WeekAnswers,
  redirectIfEnded: (body: unknown) => boolean,
): Promise<PutAnswersOutcome> {
  try {
    const response = await fetch(`/api/reflections/weeks/${week}/answers`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      keepalive: true,
    });
    const answer: unknown = await response.json().catch(() => null);
    if (response.status === 401 && redirectIfEnded(answer)) return { kind: 'session_ended' };
    const code = response.status === 409 ? bffErrorCode(answer) : null;
    if (code === 'stale_write') return { kind: 'stale' };
    if (code === 'week_finalized') return { kind: 'finalized' };
    const version = (answer as { version?: unknown } | null)?.version;
    return response.status === 200 && typeof version === 'number'
      ? { kind: 'saved', version }
      : { kind: 'failed' };
  } catch {
    return { kind: 'failed' };
  }
}
