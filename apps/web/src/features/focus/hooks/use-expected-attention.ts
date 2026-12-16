'use client';

import { useQuery } from '@tanstack/react-query';
import type { ExpectedCell } from '../types';
import { expectedAttentionQueryOptions } from '../utils/expected-attention-query';

/**
 * What each Goal of the ordered selection shows as Expected Attention. While a read runs every
 * Goal is `loading`, whatever the cache holds, so no number of another selection shows (AC-2).
 */
export function useExpectedAttention(goalIds: string[]): (goalId: string) => ExpectedCell {
  const { data, isFetching } = useQuery(expectedAttentionQueryOptions(goalIds));

  return (goalId) => {
    if (isFetching) return { kind: 'loading' };
    if (data?.kind !== 'expected') return { kind: 'unavailable' };
    const item = data.items.find((entry) => entry.goalId.toLowerCase() === goalId.toLowerCase());
    return item ? { kind: 'value', percent: item.expectedAttention } : { kind: 'unavailable' };
  };
}
