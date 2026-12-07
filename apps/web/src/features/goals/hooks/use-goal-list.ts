'use client';

import { keepPreviousData, useInfiniteQuery } from '@tanstack/react-query';
import { useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import type { GoalListFocusPlan, GoalListLoadMoreState, UseGoalList } from '../types';
import { focusRowLink } from '../utils/focus-row-link';
import { goalListKeyFilters } from '../utils/goal-list-key-filters';
import { GoalListReadError, goalListQueryOptions } from '../utils/goal-list-query';
import { useSessionClearRedirect } from './use-session-clear-redirect';

/** The Load More button itself: a button of the list root outside the table (not a row control). */
function isLoadMoreControl(
  control: Element | null,
  root: HTMLElement | null,
): control is HTMLButtonElement {
  return (
    control instanceof HTMLButtonElement && !!root?.contains(control) && !control.closest('table')
  );
}

/**
 * The Goals List of the URL: first rows, Load More, the first-rows retry and the focus after the
 * last page. Rows of the previous filters stay (dimmed) until the new first page arrives (AC-3).
 */
export function useGoalList(): UseGoalList {
  const filters = goalListKeyFilters(useSearchParams());
  const redirectIfEnded = useSessionClearRedirect();
  const query = useInfiniteQuery({
    ...goalListQueryOptions(filters, redirectIfEnded),
    placeholderData: keepPreviousData,
  });
  const [isRetrying, setIsRetrying] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const focusPlan = useRef<GoalListFocusPlan | null>(null);

  const { data, error, isFetching } = query;
  const goals = data?.pages.flatMap((page) => page.items) ?? [];
  /** From the data shown, so rows kept from the previous filters still offer Load More (blocked). */
  const hasMore = (data?.pages.at(-1)?.nextCursor ?? null) !== null;
  const key = JSON.stringify(filters);
  const hasEnded = error instanceof GoalListReadError && error.kind === 'session_ended';
  const hasFailedNext = query.isFetchNextPageError && !hasEnded;

  /** After a load: the focus moves to the first new row only when no more pages remain. */
  useEffect(() => {
    const plan = focusPlan.current;
    if (!plan || isFetching) return;
    focusPlan.current = null;
    plan.stop();
    if (plan.key !== key || plan.movedAway || hasMore || goals.length <= plan.firstNewIndex) return;
    focusRowLink(rootRef.current, plan.firstNewIndex);
  }, [isFetching, hasMore, key, goals.length]);

  function view(): UseGoalList['view'] {
    if (query.isPending) return isRetrying ? 'error' : 'loading';
    if (query.isError) {
      if (hasEnded) return data ? 'rows' : 'loading';
      return hasFailedNext ? 'rows' : 'error';
    }
    return goals.length > 0 ? 'rows' : 'none';
  }

  function loadMoreState(): GoalListLoadMoreState {
    if (hasEnded || query.isFetchingNextPage) return 'pending';
    if (hasFailedNext) return 'failed';
    return isFetching || query.isPlaceholderData ? 'blocked' : 'idle';
  }

  function planFocus() {
    const control = document.activeElement;
    if (!isLoadMoreControl(control, rootRef.current)) return;
    const plan: GoalListFocusPlan = {
      key,
      firstNewIndex: goals.length,
      movedAway: false,
      stop: () => {
        document.removeEventListener('focusin', onFocusIn);
        control.removeEventListener('focusout', onFocusOut);
      },
    };
    function onFocusIn(event: FocusEvent) {
      if (event.target !== control) plan.movedAway = true;
    }
    /**
     * Focus to the body fires no focusin. Chrome fires focusout on a control that is leaving the DOM
     * while it is still connected, so the decision waits a microtask: only a control that stays
     * connected means the user moved away.
     */
    function onFocusOut(event: FocusEvent) {
      const { target } = event;
      if (!(target instanceof Node)) return;
      queueMicrotask(() => {
        if (target.isConnected) plan.movedAway = true;
      });
    }
    focusPlan.current?.stop();
    document.addEventListener('focusin', onFocusIn);
    control.addEventListener('focusout', onFocusOut);
    focusPlan.current = plan;
  }

  function onActivate() {
    const state = loadMoreState();
    if (state !== 'idle' && state !== 'failed') return;
    planFocus();
    void query.fetchNextPage();
  }

  async function onRetry() {
    setIsRetrying(true);
    try {
      await query.refetch();
    } finally {
      setIsRetrying(false);
    }
  }

  const currentView = view();
  return {
    view: currentView,
    goals: currentView === 'rows' ? goals : [],
    filters,
    isDimmed: query.isPlaceholderData,
    loadMore: currentView === 'rows' && hasMore ? { state: loadMoreState(), onActivate } : null,
    retry: { onRetry: () => void onRetry(), isPending: isRetrying },
    rootRef,
  };
}
