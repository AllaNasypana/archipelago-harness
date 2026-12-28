import 'server-only';
import type { FinalizeWeekData } from '@archipelago/api-client';
import { API_TIMEOUT_MS, parseApiBaseUrl } from './config';
import { apiFailure, unexpectedFailure } from './errors';
import { isRecord } from './get-weekly-plan';
import { getLiveAccessToken } from './live-access-token';
import type { Result } from './types';

const FINALIZE_PATH = '/api/v1/reflections/weeks/{week}/finalize' satisfies FinalizeWeekData['url'];

/** Finalizes a week as it was confirmed. Never throws, never retries, never logs (AGENTS.md §7). */
export async function finalizeWeek(
  week: string,
  { reviewVersion, answersVersion }: FinalizeWeekData['body'],
): Promise<Result<null>> {
  try {
    const token = await getLiveAccessToken();
    if (!token.ok) return token;

    const path = FINALIZE_PATH.replace('{week}', encodeURIComponent(week));
    const response = await fetch(`${parseApiBaseUrl(process.env)}${path}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token.data}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ reviewVersion, answersVersion }),
      cache: 'no-store',
      signal: AbortSignal.timeout(API_TIMEOUT_MS),
    });
    if (response.status !== 200) {
      return await apiFailure(response, {
        expected: [
          [401, 'session_invalid'],
          [401, 'session_expired'],
          [409, 'week_review_changed'],
        ],
        fields: [],
      });
    }
    const finalized: unknown = await response.json();
    return isRecord(finalized) && finalized.status === 'finalized'
      ? { ok: true, data: null }
      : unexpectedFailure;
  } catch {
    return unexpectedFailure;
  }
}
