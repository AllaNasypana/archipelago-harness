import 'server-only';
import type { SaveWeekAnswersData } from '@archipelago/api-client';
import { isCount } from './body-checks';
import { API_TIMEOUT_MS, parseApiBaseUrl } from './config';
import { apiFailure, unexpectedFailure } from './errors';
import { isRecord } from './get-weekly-plan';
import { getLiveAccessToken } from './live-access-token';
import type { Result } from './types';

const ANSWERS_PATH =
  '/api/v1/reflections/weeks/{week}/answers' satisfies SaveWeekAnswersData['url'];

/** Saves the three answers of a week. Never throws, never retries, never logs (AGENTS.md §7). */
export async function saveWeekAnswers(
  week: string,
  { wentWell, didNotGoAsPlanned, willChangeNextWeek, version }: SaveWeekAnswersData['body'],
): Promise<Result<{ version: number }>> {
  try {
    const token = await getLiveAccessToken();
    if (!token.ok) return token;

    const path = ANSWERS_PATH.replace('{week}', encodeURIComponent(week));
    const response = await fetch(`${parseApiBaseUrl(process.env)}${path}`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${token.data}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ wentWell, didNotGoAsPlanned, willChangeNextWeek, version }),
      cache: 'no-store',
      signal: AbortSignal.timeout(API_TIMEOUT_MS),
    });
    if (response.status !== 200) {
      return await apiFailure(response, {
        expected: [
          [401, 'session_invalid'],
          [401, 'session_expired'],
          [409, 'stale_write'],
          [409, 'week_finalized'],
        ],
        fields: [],
      });
    }
    const saved: unknown = await response.json();
    return isRecord(saved) && isCount(saved.version)
      ? { ok: true, data: { version: saved.version } }
      : unexpectedFailure;
  } catch {
    return unexpectedFailure;
  }
}
