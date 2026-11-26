import 'server-only';
import type { CreateProjectData, CreateProjectRequestDto } from '@archipelago/api-client';
import type { CreatedProject } from '@/types/project';
import { API_TIMEOUT_MS, parseApiBaseUrl } from './config';
import { apiFailure, unexpectedFailure } from './errors';
import { getLiveAccessToken } from './live-access-token';
import type { Result } from './types';

const PATH = '/api/v1/projects' satisfies CreateProjectData['url'];

function isCreatedProject(body: unknown): body is CreatedProject {
  if (typeof body !== 'object' || body === null) return false;
  const { id, name } = body as Record<string, unknown>;
  return typeof id === 'string' && typeof name === 'string';
}

/** One authenticated call to NestJS; never throws, never retries, never logs (AGENTS.md §7). */
export async function createProject({
  name,
  description,
  priority,
}: CreateProjectRequestDto): Promise<Result<CreatedProject>> {
  try {
    const token = await getLiveAccessToken();
    if (!token.ok) return token;

    const response = await fetch(`${parseApiBaseUrl(process.env)}${PATH}`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token.data}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ name, description, priority } satisfies CreateProjectRequestDto),
      cache: 'no-store',
      signal: AbortSignal.timeout(API_TIMEOUT_MS),
    });

    if (response.status === 201) {
      const body: unknown = await response.json().catch(() => null);
      return isCreatedProject(body)
        ? { ok: true, data: { id: body.id, name: body.name } }
        : unexpectedFailure;
    }

    const failure = await apiFailure(response, {
      expected: [
        [400, 'validation_failed'],
        [401, 'session_invalid'],
        [401, 'session_expired'],
        [409, 'project_name_taken'],
      ],
      fields: ['name', 'description', 'priority'],
    });
    if (failure.status === 409) {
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
