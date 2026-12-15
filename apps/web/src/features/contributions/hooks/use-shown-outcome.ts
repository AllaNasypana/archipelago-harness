'use client';

import { type UseQueryResult } from '@tanstack/react-query';
import { useState } from 'react';
import { useBackgroundFailure } from '@/hooks/use-background-failure';

/**
 * The outcome a query last showed: a failed read of the re-read on return to the tab does not
 * replace it (D-05-22). State adjusted during render, no ref read.
 */
export function useShownOutcome<T extends { kind: string }>(
  queryKey: readonly unknown[],
  query: UseQueryResult<T>,
): T | undefined {
  const isBackgroundFailure = useBackgroundFailure(queryKey, query);
  const [shown, setShown] = useState(query.data);
  const next = shown && query.data?.kind === 'failed' && isBackgroundFailure ? shown : query.data;
  if (next !== shown) setShown(next);
  return next;
}
