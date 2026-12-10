import 'server-only';
import type { CreateContributionData, CreateContributionRequestDto } from '@archipelago/api-client';
import { API_TIMEOUT_MS, parseApiBaseUrl } from './config';
import { apiFailure, unexpectedFailure } from './errors';
import { getLiveAccessToken } from './live-access-token';
import type { ApiFailure, Result } from './types';

const PATH = '/api/v1/contributions' satisfies CreateContributionData['url'];

export type CreatedContribution = { id: string; date: string; goalId: string; projectId: string };

const DATE_REFUSALS = ['date_in_future', 'week_finalized', 'goal_not_active_on_date'];
const GOAL_REFUSALS = [
  'project_archived',
  'goal_archived',
  'goal_completed',
  'goal_not_found',
  'forbidden',
];

/** The form's own codes for the fields the api validates with class-validator codes (D-04-22, C4). */
function withFormCodes(failure: ApiFailure): ApiFailure {
  const { fieldErrors } = failure.error;
  if (failure.status !== 400 || !fieldErrors) return failure;
  return {
    ...failure,
    error: {
      ...failure.error,
      fieldErrors: {
        ...fieldErrors,
        ...(fieldErrors.durationMinutes && { durationMinutes: ['duration_range'] }),
        ...(fieldErrors.goalId && { goalId: ['goal_required'] }),
      },
    },
  };
}

function withRefusedField(failure: ApiFailure): ApiFailure {
  const { code } = failure.error;
  if (DATE_REFUSALS.includes(code)) {
    return { ...failure, error: { code, fieldErrors: { date: [code] } } };
  }
  if (GOAL_REFUSALS.includes(code)) {
    return { ...failure, error: { code, fieldErrors: { goalId: [code] } } };
  }
  return failure;
}

function toCreated(body: unknown): CreatedContribution | null {
  if (typeof body !== 'object' || body === null) return null;
  const { id, date, goalId, projectId } = body as Record<string, unknown>;
  return typeof id === 'string' &&
    typeof date === 'string' &&
    typeof goalId === 'string' &&
    typeof projectId === 'string'
    ? { id, date, goalId, projectId }
    : null;
}

/** One authenticated call to NestJS; `201` and `200` (a repeat) both return the saved entry. Never throws, retries or logs (AGENTS.md §7). */
export async function createContribution({
  goalId,
  date,
  durationMinutes,
  note,
  requestId,
}: CreateContributionRequestDto): Promise<Result<CreatedContribution>> {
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
        goalId,
        date,
        durationMinutes,
        note,
        requestId,
      } satisfies CreateContributionRequestDto),
      cache: 'no-store',
      signal: AbortSignal.timeout(API_TIMEOUT_MS),
    });

    if (response.status === 201 || response.status === 200) {
      const body: unknown = await response.json().catch(() => null);
      const created = toCreated(body);
      return created ? { ok: true, data: created } : unexpectedFailure;
    }

    const failure = await apiFailure(response, {
      expected: [
        [401, 'session_invalid'],
        [401, 'session_expired'],
        [422, 'date_in_future'],
        [409, 'week_finalized'],
        [422, 'goal_not_active_on_date'],
        [409, 'project_archived'],
        [409, 'goal_archived'],
        [409, 'goal_completed'],
        [404, 'goal_not_found'],
        [403, 'forbidden'],
      ],
      fields: ['goalId', 'date', 'durationMinutes', 'note', 'requestId'],
    });
    return withRefusedField(withFormCodes(failure));
  } catch {
    return unexpectedFailure;
  }
}
