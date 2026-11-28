import 'server-only';
import type { GetProjectData, ProjectResponseDto } from '@archipelago/api-client';
import { API_TIMEOUT_MS, parseApiBaseUrl } from './config';
import { apiFailure, unexpectedFailure } from './errors';
import { getLiveAccessToken } from './live-access-token';
import type { Result } from './types';

const PROJECT_PATH = '/api/v1/projects/{id}' satisfies GetProjectData['url'];

/** What the Projects list needs; the list never reads or sends a `version`. */
export type ProjectSummary = Pick<
  ProjectResponseDto,
  'id' | 'name' | 'description' | 'priority' | 'status'
>;
export type Project = ProjectSummary & Pick<ProjectResponseDto, 'version'>;

const PRIORITIES: readonly unknown[] = ['P1', 'P2', 'P3'] satisfies Project['priority'][];
const STATUSES: readonly unknown[] = ['active', 'archived'] satisfies Project['status'][];

export function isProjectSummaryBody(body: unknown): body is ProjectSummary {
  if (typeof body !== 'object' || body === null) return false;
  const { id, name, description, priority, status } = body as Record<string, unknown>;
  return (
    typeof id === 'string' &&
    typeof name === 'string' &&
    (typeof description === 'string' || description === null) &&
    PRIORITIES.includes(priority) &&
    STATUSES.includes(status)
  );
}

export function isProjectBody(body: unknown): body is Project {
  if (!isProjectSummaryBody(body)) return false;
  const { version } = body as Record<string, unknown>;
  return Number.isInteger(version) && (version as number) >= 1;
}

/** One authenticated call to NestJS; never throws, never retries, never logs (AGENTS.md §7). */
export async function getProject(id: string): Promise<Result<Project>> {
  try {
    const token = await getLiveAccessToken();
    if (!token.ok) return token;

    const path = PROJECT_PATH.replace('{id}', encodeURIComponent(id));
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
          [403, 'forbidden'],
          [404, 'project_not_found'],
        ],
        fields: ['id'],
      });
    }

    const body: unknown = await response.json();
    if (!isProjectBody(body)) return unexpectedFailure;
    const { id: projectId, name, description, priority, status, version } = body;
    return { ok: true, data: { id: projectId, name, description, priority, status, version } };
  } catch {
    return unexpectedFailure;
  }
}
