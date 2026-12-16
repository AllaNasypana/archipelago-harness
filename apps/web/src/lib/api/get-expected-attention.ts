import 'server-only';
import type { GetExpectedAttentionData } from '@archipelago/api-client';
import { API_TIMEOUT_MS, parseApiBaseUrl } from './config';
import { apiFailure, unexpectedFailure } from './errors';
import { getLiveAccessToken } from './live-access-token';
import type { Result } from './types';

const EXPECTED_PATH = '/api/v1/focus/expected-attention' satisfies GetExpectedAttentionData['url'];

/** The Expected Attention the api computed for one Goal, in whole percent. */
export type ExpectedAttentionItem = { goalId: string; expectedAttention: number };

function toItems(body: unknown): ExpectedAttentionItem[] | null {
  if (typeof body !== 'object' || body === null) return null;
  const { items } = body as Record<string, unknown>;
  if (!Array.isArray(items)) return null;
  const parsed: ExpectedAttentionItem[] = [];
  for (const item of items as unknown[]) {
    if (typeof item !== 'object' || item === null) return null;
    const { goalId, expectedAttention } = item as Record<string, unknown>;
    if (typeof goalId !== 'string' || !Number.isInteger(expectedAttention)) return null;
    parsed.push({ goalId, expectedAttention: expectedAttention as number });
  }
  return parsed;
}

/** The Expected Attention of the Goals in plan order. Never throws, retries or logs. */
export async function getExpectedAttention(
  goalIds: string[],
): Promise<Result<ExpectedAttentionItem[]>> {
  try {
    const token = await getLiveAccessToken();
    if (!token.ok) return token;

    const params = new URLSearchParams();
    for (const goalId of goalIds) params.append('goalId', goalId);
    const response = await fetch(`${parseApiBaseUrl(process.env)}${EXPECTED_PATH}?${params}`, {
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
        fields: ['goalId'],
      });
    }
    const items = toItems(await response.json());
    return items ? { ok: true, data: items } : unexpectedFailure;
  } catch {
    return unexpectedFailure;
  }
}
