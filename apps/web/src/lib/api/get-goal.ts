import 'server-only';
import type {
  GetGoalData,
  GoalDetailsResponseDto,
  GoalProjectDto,
  GoalReadResponseDto,
} from '@archipelago/api-client';
import { API_TIMEOUT_MS, parseApiBaseUrl } from './config';
import { apiFailure, unexpectedFailure } from './errors';
import { getLiveAccessToken } from './live-access-token';
import { isDateShape } from '@/lib/utils/is-date-shape';
import type { Result } from './types';

const GOAL_PATH = '/api/v1/goals/{id}' satisfies GetGoalData['url'];

/** What Goal Details and Edit show; `createdAt` and `projectId` are dropped. */
export type Goal = Pick<
  GoalDetailsResponseDto,
  | 'id'
  | 'name'
  | 'description'
  | 'priority'
  | 'status'
  | 'archived'
  | 'progress'
  | 'deadline'
  | 'version'
> & { project: Pick<GoalProjectDto, 'id' | 'name' | 'archived'> };

/** Goal Details read: the Goal plus the api's Overdue and archived-with-Project flags. */
export type GoalRead = Goal & Pick<GoalReadResponseDto, 'overdue' | 'archivedWithProject'>;

const PRIORITIES: readonly unknown[] = ['P1', 'P2', 'P3'] satisfies Goal['priority'][];
const STATUSES: readonly unknown[] = ['active', 'completed'] satisfies Goal['status'][];

const isNullableString = (value: unknown): value is string | null =>
  typeof value === 'string' || value === null;

function isGoalProject(project: unknown): project is Goal['project'] {
  if (typeof project !== 'object' || project === null) return false;
  const { id, name, archived } = project as Record<string, unknown>;
  return typeof id === 'string' && typeof name === 'string' && typeof archived === 'boolean';
}

export function isGoalBody(body: unknown): body is Goal {
  if (typeof body !== 'object' || body === null) return false;
  const {
    id,
    name,
    description,
    priority,
    status,
    archived,
    progress,
    deadline,
    version,
    project,
  } = body as Record<string, unknown>;
  return (
    typeof id === 'string' &&
    typeof name === 'string' &&
    isNullableString(description) &&
    PRIORITIES.includes(priority) &&
    STATUSES.includes(status) &&
    typeof archived === 'boolean' &&
    Number.isInteger(progress) &&
    (progress as number) >= 0 &&
    (progress as number) <= 100 &&
    (deadline === null || isDateShape(deadline)) &&
    Number.isInteger(version) &&
    (version as number) >= 1 &&
    isGoalProject(project)
  );
}

/**
 * A Goal body with boolean `overdue` and `archivedWithProject`; `overdue` without a Deadline is a
 * pair the api never sends.
 */
export function isGoalReadBody(body: unknown): body is GoalRead {
  if (!isGoalBody(body)) return false;
  const { overdue, archivedWithProject } = body as Record<string, unknown>;
  return (
    typeof overdue === 'boolean' &&
    typeof archivedWithProject === 'boolean' &&
    !(overdue && body.deadline === null)
  );
}

/** One authenticated call to NestJS; never throws, never retries, never logs (AGENTS.md §7). */
export async function getGoal(id: string): Promise<Result<GoalRead>> {
  try {
    const token = await getLiveAccessToken();
    if (!token.ok) return token;

    const path = GOAL_PATH.replace('{id}', encodeURIComponent(id));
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
          [404, 'goal_not_found'],
        ],
        fields: ['id'],
      });
    }

    const body: unknown = await response.json();
    if (!isGoalReadBody(body)) return unexpectedFailure;
    const {
      id: goalId,
      name,
      description,
      priority,
      status,
      archived,
      progress,
      deadline,
      version,
      overdue,
      archivedWithProject,
    } = body;
    const { id: projectId, name: projectName, archived: projectArchived } = body.project;
    return {
      ok: true,
      data: {
        id: goalId,
        name,
        description,
        priority,
        status,
        archived,
        progress,
        deadline,
        version,
        overdue,
        archivedWithProject,
        project: { id: projectId, name: projectName, archived: projectArchived },
      },
    };
  } catch {
    return unexpectedFailure;
  }
}
