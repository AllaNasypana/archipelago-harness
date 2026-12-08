import 'server-only';
import type { UpdateGoalData, UpdateGoalRequestDto } from '@archipelago/api-client';
import { API_TIMEOUT_MS, parseApiBaseUrl } from './config';
import { apiFailure, unexpectedFailure } from './errors';
import { isGoalBody } from './get-goal';
import { getLiveAccessToken } from './live-access-token';
import type { Result } from './types';

const PATH = '/api/v1/goals/{id}' satisfies UpdateGoalData['url'];

/** One authenticated call to NestJS; never throws, never retries, never logs (AGENTS.md §7). */
export async function updateGoal(
  id: string,
  { name, description, priority, deadline, version }: UpdateGoalRequestDto,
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
        body: JSON.stringify({
          name,
          description,
          priority,
          deadline,
          version,
        } satisfies UpdateGoalRequestDto),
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
        [422, 'goal_deadline_before_today'],
        [409, 'goal_name_taken'],
        [409, 'stale_write'],
        [409, 'project_archived'],
        [409, 'goal_archived'],
      ],
      fields: ['name', 'description', 'priority', 'deadline'],
    });
    if (failure.error.code === 'goal_name_taken') {
      return {
        ...failure,
        error: { ...failure.error, fieldErrors: { name: [failure.error.code] } },
      };
    }
    if (failure.error.code === 'goal_deadline_before_today') {
      return {
        ...failure,
        error: { ...failure.error, fieldErrors: { deadline: [failure.error.code] } },
      };
    }
    return failure;
  } catch {
    return unexpectedFailure;
  }
}
