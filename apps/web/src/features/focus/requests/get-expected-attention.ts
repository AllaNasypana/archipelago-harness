import type { ExpectedAttentionOutcome } from '../types';

const FAILED: ExpectedAttentionOutcome = { kind: 'failed' };

function toItems(body: unknown, goalIds: string[]): ExpectedAttentionOutcome {
  if (typeof body !== 'object' || body === null) return FAILED;
  const { items } = body as Record<string, unknown>;
  if (!Array.isArray(items) || items.length !== goalIds.length) return FAILED;
  const parsed: { goalId: string; expectedAttention: number }[] = [];
  for (const [index, item] of (items as unknown[]).entries()) {
    if (typeof item !== 'object' || item === null) return FAILED;
    const { goalId, expectedAttention } = item as Record<string, unknown>;
    if (typeof goalId !== 'string' || !Number.isInteger(expectedAttention)) return FAILED;
    if (goalId.toLowerCase() !== goalIds[index]?.toLowerCase()) return FAILED;
    parsed.push({ goalId, expectedAttention: expectedAttention as number });
  }
  return { kind: 'expected', items: parsed };
}

/**
 * The Expected Attention of the Goals in order from the same-origin BFF. A failure is a value, it
 * never redirects and nothing is retried (BR-023 advisory, D-03-42).
 */
export async function getExpectedAttention(goalIds: string[]): Promise<ExpectedAttentionOutcome> {
  try {
    const params = new URLSearchParams();
    for (const goalId of goalIds) params.append('goalId', goalId);
    const response = await fetch(`/api/focus/expected-attention?${params}`);
    if (response.status !== 200) return FAILED;
    return toItems(await response.json().catch(() => null), goalIds);
  } catch {
    return FAILED;
  }
}
