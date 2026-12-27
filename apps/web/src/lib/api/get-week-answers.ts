import 'server-only';
import type { GetWeekAnswersData, WeekAnswersResponseDto } from '@archipelago/api-client';
import { isCount } from './body-checks';
import { API_TIMEOUT_MS, parseApiBaseUrl } from './config';
import { apiFailure, unexpectedFailure } from './errors';
import { isRecord } from './get-weekly-plan';
import { getLiveAccessToken } from './live-access-token';
import type { Result } from './types';

const ANSWERS_PATH = '/api/v1/reflections/weeks/{week}/answers' satisfies GetWeekAnswersData['url'];

function toAnswers(body: unknown): WeekAnswersResponseDto | null {
  if (!isRecord(body)) return null;
  const { wentWell, didNotGoAsPlanned, willChangeNextWeek, version } = body;
  return typeof wentWell === 'string' &&
    typeof didNotGoAsPlanned === 'string' &&
    typeof willChangeNextWeek === 'string' &&
    isCount(version)
    ? { wentWell, didNotGoAsPlanned, willChangeNextWeek, version }
    : null;
}

/** The saved answers of a week. Never throws, never retries, never logs (AGENTS.md §7). */
export async function getWeekAnswers(week: string): Promise<Result<WeekAnswersResponseDto>> {
  try {
    const token = await getLiveAccessToken();
    if (!token.ok) return token;

    const path = ANSWERS_PATH.replace('{week}', encodeURIComponent(week));
    const response = await fetch(`${parseApiBaseUrl(process.env)}${path}`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${token.data}` },
      cache: 'no-store',
      signal: AbortSignal.timeout(API_TIMEOUT_MS),
    });
    if (response.status !== 200) {
      return await apiFailure(response, {
        expected: [
          [401, 'session_invalid'],
          [401, 'session_expired'],
        ],
        fields: [],
      });
    }
    const answers = toAnswers(await response.json());
    return answers ? { ok: true, data: answers } : unexpectedFailure;
  } catch {
    return unexpectedFailure;
  }
}
