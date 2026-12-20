import 'server-only';
import type { GetCarryForwardData } from '@archipelago/api-client';
import { isDateShape } from '@/lib/utils/is-date-shape';
import { API_TIMEOUT_MS, parseApiBaseUrl } from './config';
import { apiFailure, unexpectedFailure } from './errors';
import { getLiveAccessToken } from './live-access-token';
import { toRead, type PlanVersion } from './get-weekly-plan';
import type { Result } from './types';

const CARRY_PATH = '/api/v1/focus/plans/{week}/carry-forward' satisfies GetCarryForwardData['url'];

export type CarryForwardRead = { weekStart: string; plan: PlanVersion | null };

function toCarry(body: unknown): CarryForwardRead | null {
  const read = toRead(body);
  const weekStart = (body as Record<string, unknown>).weekStart;
  return read && isDateShape(weekStart) ? { weekStart, plan: read.plan } : null;
}

/**
 * The confirmed plan of the week before `week` with that week's start, or `plan: null` when
 * there is nothing to carry. Never throws, never retries, never logs (AGENTS.md §7).
 */
export async function getCarryForward(week: string): Promise<Result<CarryForwardRead>> {
  try {
    const token = await getLiveAccessToken();
    if (!token.ok) return token;

    const response = await fetch(
      `${parseApiBaseUrl(process.env)}${CARRY_PATH.replace('{week}', encodeURIComponent(week))}`,
      {
        method: 'GET',
        headers: { Authorization: `Bearer ${token.data}` },
        cache: 'no-store',
        signal: AbortSignal.timeout(API_TIMEOUT_MS),
      },
    );
    if (response.status !== 200) {
      return await apiFailure(response, {
        expected: [
          [400, 'validation_failed'],
          [401, 'session_invalid'],
          [401, 'session_expired'],
        ],
        fields: ['week'],
      });
    }
    const read = toCarry(await response.json());
    return read ? { ok: true, data: read } : unexpectedFailure;
  } catch {
    return unexpectedFailure;
  }
}
