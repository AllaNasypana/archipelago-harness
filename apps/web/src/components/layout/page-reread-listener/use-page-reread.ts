'use client';

import { useIsMutating, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useSyncExternalStore, useTransition } from 'react';
import { useLeaveGuard } from '@/hooks/use-leave-guard';
import {
  dropAllMarks,
  dropMark,
  dropPendingMarks,
  getRereadSnapshot,
  getServerRereadSnapshot,
  settleMark,
  subscribeRereadStore,
} from '@/lib/utils/page-reread-store';
import { isPageRereadQuery, markActiveQueries, type Phase } from './mark-active-queries';
import { getOnline } from './network-online';
import { nextBaseline, type RevisionState } from './revision-baseline';
import { useRevisionPoll, type RevisionAnswer } from './use-revision-poll';

/**
 * Re-reads the page when the user comes back to it or the Workspace revision polled every 5 s
 * changes: the queries at once, the server-read parts in one transition that waits for every
 * hold (D-05-18, D-05-19).
 */
export function usePageReread(): void {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { remarkSentinel } = useLeaveGuard();
  const isMutating = useIsMutating() > 0;
  const { isHeld } = useSyncExternalStore(
    subscribeRereadStore,
    getRereadSnapshot,
    getServerRereadSnapshot,
  );
  // Never `useRefreshTransition`: the listener's own refresh is no hold.
  const [isPending, startTransition] = useTransition();
  const phase = useRef<Phase>('idle');
  const wasPending = useRef(false);
  const revision = useRef<RevisionState>({ baseline: null, generation: 0 });

  function resetBaseline() {
    revision.current = nextBaseline(revision.current, { type: 'reset' }).state;
  }

  function refreshIfFree() {
    if (phase.current !== 'due') return;
    if (!getOnline() || getRereadSnapshot().isHeld || queryClient.isMutating() > 0) return;
    phase.current = 'running';
    startTransition(() => router.refresh());
  }

  function startReread(): boolean {
    if (phase.current !== 'idle') return false;
    markActiveQueries(queryClient);
    void queryClient.invalidateQueries({ predicate: isPageRereadQuery }, { cancelRefetch: false });
    phase.current = 'due';
    refreshIfFree();
    return true;
  }

  function startPoll(): RevisionAnswer | null {
    if (queryClient.isMutating() > 0) return null;
    const { generation } = revision.current;
    return (polled) => {
      const step = nextBaseline(revision.current, {
        type: 'answer',
        revision: polled,
        generation,
        canCompare: queryClient.isMutating() === 0,
        isIdle: phase.current === 'idle',
      });
      revision.current = step.state;
      if (step.outcome === 'changed') startReread();
    };
  }

  useRevisionPoll(startPoll);

  function onTrigger() {
    if (startReread()) resetBaseline();
    else refreshIfFree(); // a refresh held while offline runs when `online` arrives
  }
  function onVisibility() {
    if (document.visibilityState === 'visible') onTrigger();
  }
  function onPageShow(event: PageTransitionEvent) {
    if (event.persisted) onTrigger();
  }

  const latest = useRef({ onTrigger, onVisibility, onPageShow });
  useEffect(() => {
    latest.current = { onTrigger, onVisibility, onPageShow };
  });

  // Added once: a listener removed during an event's dispatch is skipped (the `online` re-read).
  useEffect(() => {
    const onVisibility = () => latest.current.onVisibility();
    const onTrigger = () => latest.current.onTrigger();
    const onPageShow = (event: PageTransitionEvent) => latest.current.onPageShow(event);
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('focus', onTrigger);
    window.addEventListener('online', onTrigger);
    window.addEventListener('pageshow', onPageShow);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('focus', onTrigger);
      window.removeEventListener('online', onTrigger);
      window.removeEventListener('pageshow', onPageShow);
    };
  }, []);

  // The last hold ended: the refresh that waited for it runs once.
  useEffect(() => {
    if (!isHeld && !isMutating) refreshIfFree();
  });

  // The edge where the listener's own refresh ends: the history sentinel is marked again (AC-6).
  useEffect(() => {
    if (isPending) {
      wasPending.current = true;
      return;
    }
    if (!wasPending.current) return;
    wasPending.current = false;
    phase.current = 'idle';
    remarkSentinel();
  });

  useEffect(() => {
    const cache = queryClient.getQueryCache();
    const stopQueries = cache.subscribe((event) => {
      const { queryHash } = event.query;
      if (event.type === 'removed') {
        dropMark(queryHash);
        return;
      }
      if (event.type !== 'updated') return;
      if (event.action.type !== 'success' && event.action.type !== 'error') return;
      const mark = getRereadSnapshot().marks.get(queryHash);
      if (!mark) return;
      if (mark.phase === 'settled') dropMark(queryHash);
      else settleMark(queryHash, event.query.state);
    });
    const stopMutations = queryClient.getMutationCache().subscribe((event) => {
      if (event.type !== 'added') return;
      dropPendingMarks();
      resetBaseline();
    });
    return () => {
      stopQueries();
      stopMutations();
      dropAllMarks();
    };
  }, [queryClient]);
}
