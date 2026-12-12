import 'server-only';
import type { UpdateGoalProgressData, UpdateGoalProgressRequestDto } from '@archipelago/api-client';
import { API_TIMEOUT_MS, parseApiBaseUrl } from './config';
import { apiFailure, unexpectedFailure } from './errors';
import { isGoalBody } from './get-goal';
import { getLiveAccessToken } from './live-access-token';
import type { ApiFailure, Result } from './types';

const PATH = '/api/v1/goals/{id}/progress' satisfies UpdateGoalProgressData['url'];

/** The api's range codes on `progress` become the one code the form shows (as `duration_range`). */
function withProgressCode(failure: ApiFailure): ApiFailure {
  const { fieldErrors } = failure.error;
  if (!fieldErrors?.progress) return failure;
  return {
    ...failure,
    error: { ...failure.error, fieldErrors: { ...fieldErrors, progress: ['progress_range'] } },
  };
}

/** One authenticated call to NestJS; never throws, never retries, never logs (AGENTS.md §7). */
export async function updateGoalProgress(
  id: string,
  { progress, note, version }: UpdateGoalProgressRequestDto,
): Promise<Result<{ id: string }>> {
  try {
    const token = await getLiveAccessToken();
    if (!token.ok) return token;

    const response = await fetch(
      `${parseApiBaseUrl(process.env)}${PATH.replace('{id}', encodeURIComponent(id))}`,
      {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token.data}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ progress, note, version } satisfies UpdateGoalProgressRequestDto),
        cache: 'no-store',
        signal: AbortSignal.timeout(API_TIMEOUT_MS),
      },
    );

    if (response.status === 200) {
      const body: unknown = await response.json().catch(() => null);
      return isGoalBody(body) ? { ok: true, data: { id: body.id } } : unexpectedFailure;
    }

    const failure = await apiFailure(response, {
      expected: [
        [401, 'session_invalid'],
        [401, 'session_expired'],
        [409, 'stale_write'],
        [409, 'goal_completed'],
        [409, 'goal_archived'],
        [409, 'project_archived'],
      ],
      fields: ['progress', 'note'],
    });
    return withProgressCode(failure);
  } catch {
    return unexpectedFailure;
  }
}
