import 'server-only';
import type { UpdateContributionData, UpdateContributionRequestDto } from '@archipelago/api-client';
import { API_TIMEOUT_MS, parseApiBaseUrl } from './config';
import { withDateRefusal, withFormCodes } from './contribution-refusals';
import { apiFailure, unexpectedFailure } from './errors';
import { getLiveAccessToken } from './live-access-token';
import type { Result } from './types';

const PATH = '/api/v1/contributions/{id}' satisfies UpdateContributionData['url'];

function toId(body: unknown): string | null {
  if (typeof body !== 'object' || body === null) return null;
  const { id } = body as Record<string, unknown>;
  return typeof id === 'string' ? id : null;
}

/** One authenticated call to NestJS; never throws, never retries, never logs (AGENTS.md §7). */
export async function updateContribution(
  id: string,
  { date, durationMinutes, note, version }: UpdateContributionRequestDto,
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
          date,
          durationMinutes,
          note,
          version,
        } satisfies UpdateContributionRequestDto),
        cache: 'no-store',
        signal: AbortSignal.timeout(API_TIMEOUT_MS),
      },
    );

    if (response.status === 200) {
      const body: unknown = await response.json().catch(() => null);
      const savedId = toId(body);
      return savedId ? { ok: true, data: { id: savedId } } : unexpectedFailure;
    }

    const failure = await apiFailure(response, {
      expected: [
        [401, 'session_invalid'],
        [401, 'session_expired'],
        [422, 'date_in_future'],
        [422, 'goal_not_active_on_date'],
        [409, 'week_finalized'],
        [409, 'stale_write'],
        [409, 'project_archived'],
        [409, 'goal_archived'],
        [409, 'goal_completed'],
        [404, 'contribution_not_found'],
        [403, 'forbidden'],
      ],
      fields: ['date', 'durationMinutes', 'note'],
    });
    return withDateRefusal(withFormCodes(failure));
  } catch {
    return unexpectedFailure;
  }
}
