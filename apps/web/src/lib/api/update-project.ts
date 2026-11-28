import 'server-only';
import type { UpdateProjectData, UpdateProjectRequestDto } from '@archipelago/api-client';
import { API_TIMEOUT_MS, parseApiBaseUrl } from './config';
import { apiFailure, unexpectedFailure } from './errors';
import { isProjectBody } from './get-project';
import { getLiveAccessToken } from './live-access-token';
import type { Result } from './types';

const PATH = '/api/v1/projects/{id}' satisfies UpdateProjectData['url'];

/** One authenticated call to NestJS; never throws, never retries, never logs (AGENTS.md §7). */
export async function updateProject(
  id: string,
  { name, description, priority, version }: UpdateProjectRequestDto,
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
          version,
        } satisfies UpdateProjectRequestDto),
        cache: 'no-store',
        signal: AbortSignal.timeout(API_TIMEOUT_MS),
      },
    );

    if (response.status === 200) {
      const body: unknown = await response.json().catch(() => null);
      return isProjectBody(body) ? { ok: true, data: { id: body.id } } : unexpectedFailure;
    }

    const failure = await apiFailure(response, {
      expected: [
        [401, 'session_invalid'],
        [401, 'session_expired'],
        [409, 'project_name_taken'],
        [409, 'stale_write'],
        [409, 'project_archived'],
      ],
      fields: ['name', 'description', 'priority'],
    });
    if (failure.error.code === 'project_name_taken') {
      return {
        ...failure,
        error: { ...failure.error, fieldErrors: { name: [failure.error.code] } },
      };
    }
    return failure;
  } catch {
    return unexpectedFailure;
  }
}
