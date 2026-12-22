'use client';

import { useQuery } from '@tanstack/react-query';
import { useRef, useState, type RefObject } from 'react';
import { useSessionClearRedirect } from '@/hooks/use-session-clear-redirect';
import type { ImpactReadOutcome, ImpactReadState } from '@/types/impact-read';

type UseImpactReadArgs<T> = {
  queryKey: readonly unknown[];
  read: (redirectIfEnded: (body: unknown) => boolean) => Promise<ImpactReadOutcome<T>>;
  isOpen: boolean;
};

type UseImpactRead<T> = {
  state: ImpactReadState;
  impact: T | null;
  isRetrying: boolean;
  retry: () => void;
  retryRef: RefObject<HTMLButtonElement | null>;
  cancelRef: RefObject<HTMLButtonElement | null>;
};

/**
 * What a confirmation reads when it opens, and again on Try again only (D-06-33): the page
 * re-read and a reconnect leave it. While a read runs (whatever the cache holds) the state is
 * `loading`; a retry keeps `failed`. A session end stays `loading`: the page is being replaced.
 */
export function useImpactRead<T>({
  queryKey,
  read,
  isOpen,
}: UseImpactReadArgs<T>): UseImpactRead<T> {
  const redirectIfEnded = useSessionClearRedirect();
  const [isRetrying, setIsRetrying] = useState(false);
  const retryRef = useRef<HTMLButtonElement | null>(null);
  const cancelRef = useRef<HTMLButtonElement | null>(null);
  const { data, isFetching, refetch } = useQuery({
    queryKey,
    queryFn: () => read(redirectIfEnded),
    enabled: isOpen,
    staleTime: 0,
    gcTime: 0,
    // Offline the read runs and fails at once, so Try again is offered instead of a paused read.
    networkMode: 'always',
    refetchOnReconnect: false,
    meta: { pageReread: false },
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
    impact: ready ? impact : null,
    isRetrying,
    retry,
    retryRef,
    cancelRef,
  };
}
