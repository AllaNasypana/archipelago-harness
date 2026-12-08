import 'server-only';
import type { CreateGoalData, CreateGoalRequestDto } from '@archipelago/api-client';
import type { CreatedGoal } from '@/types/goal';
import { API_TIMEOUT_MS, parseApiBaseUrl } from './config';
import { apiFailure, unexpectedFailure } from './errors';
import { getLiveAccessToken } from './live-access-token';
import type { Result } from './types';

const PATH = '/api/v1/goals' satisfies CreateGoalData['url'];

function isCreatedGoal(body: unknown): body is CreatedGoal {
  if (typeof body !== 'object' || body === null) return false;
  const { id, projectId, name } = body as Record<string, unknown>;
  return typeof id === 'string' && typeof projectId === 'string' && typeof name === 'string';
}

/** One authenticated call to NestJS; never throws, never retries, never logs (AGENTS.md §7). */
export async function createGoal({
  name,
  projectId,
  priority,
  description,
  deadline,
}: CreateGoalRequestDto): Promise<Result<CreatedGoal>> {
  try {
    const token = await getLiveAccessToken();
    if (!token.ok) return token;

    const response = await fetch(`${parseApiBaseUrl(process.env)}${PATH}`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token.data}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        name,
        projectId,
        priority,
        description,
        deadline,
      } satisfies CreateGoalRequestDto),
      cache: 'no-store',
      signal: AbortSignal.timeout(API_TIMEOUT_MS),
    });

    if (response.status === 201) {
      const body: unknown = await response.json().catch(() => null);
      return isCreatedGoal(body)
        ? { ok: true, data: { id: body.id, projectId: body.projectId, name: body.name } }
        : unexpectedFailure;
    }

    const failure = await apiFailure(response, {
      expected: [
        [400, 'validation_failed'],
        [401, 'session_invalid'],
        [401, 'session_expired'],
        [422, 'goal_deadline_before_today'],
        [409, 'goal_name_taken'],
        [409, 'project_archived'],
      ],
      fields: ['name', 'projectId', 'priority', 'description', 'deadline'],
    });
    if (failure.status === 409 && failure.error.code === 'goal_name_taken') {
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
