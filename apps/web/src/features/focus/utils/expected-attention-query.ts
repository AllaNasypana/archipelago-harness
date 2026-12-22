import { EXPECTED_ATTENTION_QUERY_KEY } from '../constants';
import { getExpectedAttention } from '../requests/get-expected-attention';
import type { ExpectedAttentionOutcome } from '../types';

/**
 * Expected Attention of the Goals in order. It is never cached: an answer belongs to one ordered
 * selection and the web never reuses or computes another (D-06-07).
 */
export function expectedAttentionQueryOptions(goalIds: string[]) {
  return {
    queryKey: [...EXPECTED_ATTENTION_QUERY_KEY, goalIds] as const,
    enabled: goalIds.length > 0,
    staleTime: 0,
    gcTime: 0,
    queryFn: (): Promise<ExpectedAttentionOutcome> => getExpectedAttention(goalIds),
  };
}
