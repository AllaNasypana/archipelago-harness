'use client';

import { useQuery } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { useI18n } from '@/features/i18n';
import { useSessionClearRedirect } from '@/hooks/use-session-clear-redirect';
import { GOAL_IMPACT_QUERY_KEY } from '../constants';
import { getGoalImpact } from '../requests/get-goal-impact';
import type { UseGoalImpact, UseGoalImpactArgs } from '../types';
import { goalImpactLines } from '../utils/goal-impact-lines';

/**
 * The Weeks a Goal action leaves needing a review, read on every opening of its confirmation.
 * While a read runs (whatever the cache holds) the state is `loading`; a retry keeps `failed`.
 * A session end stays `loading`: the page is being replaced.
 */
export function useGoalImpact({ goalId, kind, isOpen }: UseGoalImpactArgs): UseGoalImpact {
  const { locale, messages } = useI18n();
  const redirectIfEnded = useSessionClearRedirect();
  const [isRetrying, setIsRetrying] = useState(false);
  const retryRef = useRef<HTMLButtonElement | null>(null);
  const cancelRef = useRef<HTMLButtonElement | null>(null);
  const { data, isFetching, refetch } = useQuery({
    queryKey: [...GOAL_IMPACT_QUERY_KEY, kind, goalId],
    queryFn: () => getGoalImpact(goalId, kind, redirectIfEnded),
    enabled: isOpen,
    staleTime: 0,
    gcTime: 0,
    // Offline the read runs and fails at once, so Try again is offered instead of a paused read.
    networkMode: 'always',
  });

  function retry() {
    if (isRetrying) return;
    const wasOnRetry = document.activeElement === retryRef.current;
    setIsRetrying(true);
    void refetch()
      .then((result) => {
        if (result.data?.kind !== 'impact' || !wasOnRetry) return;
        const active = document.activeElement;
        if (active === retryRef.current || active === document.body || active === null) {
          cancelRef.current?.focus();
        }
      })
      .finally(() => setIsRetrying(false));
  }

  const impact = data?.kind === 'impact' ? data.impact : null;
  const failed = isRetrying || (!isFetching && data?.kind === 'failed');
  const ready = !failed && !isFetching && impact !== null;

  return {
    state: failed ? 'failed' : ready ? 'ready' : 'loading',
    lines: ready ? goalImpactLines(locale, messages, kind, impact) : [],
    isRetrying,
    retry,
    retryRef,
    cancelRef,
  };
}
