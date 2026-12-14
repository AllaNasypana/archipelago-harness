'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { useLeaveGuard } from '@/hooks/use-leave-guard';
import { useRefreshTransition } from '@/hooks/use-refresh-transition';
import type { ReReadKind, UpdateProgressGoal } from '../types';

/**
 * Reads the page again with `router.refresh()` in its own transition and judges the fresh `goal`
 * at the edge where the transition stops pending. Next restores a popped entry and discards a
 * pending refresh, so a Back during the re-read starts the same one again.
 */
export function useProgressReread(
  goal: UpdateProgressGoal,
  judge: (kind: Exclude<ReReadKind, 'settle'>, fresh: UpdateProgressGoal) => void,
) {
  const router = useRouter();
  const { remarkSentinel } = useLeaveGuard();
  const [kind, setKind] = useState<ReReadKind | null>(null);
  const [isPending, startReread] = useRefreshTransition();
  const wasPending = useRef(false);
  const hasPopped = useRef(false);

  function reread(next: ReReadKind) {
    setKind(next);
    startReread(() => router.refresh());
  }

  useEffect(() => {
    if (kind === null) return;
    const handlePop = () => {
      hasPopped.current = true;
    };
    window.addEventListener('popstate', handlePop);
    return () => window.removeEventListener('popstate', handlePop);
  }, [kind]);

  useEffect(() => {
    if (isPending) {
      wasPending.current = true;
      return;
    }
    if (!wasPending.current || kind === null) return;
    wasPending.current = false;
    if (hasPopped.current) {
      hasPopped.current = false;
      startReread(() => router.refresh());
      return;
    }
    remarkSentinel();
    setKind(null);
    if (kind !== 'settle') judge(kind, goal);
  }, [isPending, kind, goal, judge, router, remarkSentinel, startReread]);

  return { kind, reread };
}
