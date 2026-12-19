'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useLeaveGuard } from '@/hooks/use-leave-guard';
import { useRefreshTransition } from '@/hooks/use-refresh-transition';
import { useRereadHold } from '@/hooks/use-reread-hold';
import { focusPageTitle } from '@/lib/utils/focus-page-title';

/** The Empty ↔ form switch of a plannable week and the re-read after the plan is stored. */
export function useWeeklyPlanCreate() {
  const router = useRouter();
  const { remarkSentinel } = useLeaveGuard();
  const [isRefreshing, startRefresh] = useRefreshTransition();
  const [isOpen, setIsOpen] = useState(false);
  const createRef = useRef<HTMLButtonElement>(null);
  const isCancelled = useRef(false);
  const isStored = useRef(false);
  useRereadHold(isOpen);

  /** A re-read that ends may have dropped the sentinel the open draft keeps (AC-5, AC-6). */
  const wasRefreshing = useRef(false);
  useEffect(() => {
    if (wasRefreshing.current && !isRefreshing) remarkSentinel();
    wasRefreshing.current = isRefreshing;
  }, [isRefreshing, remarkSentinel]);

  /** Cancel puts the Create button back on the page, and the focus on it. */
  useEffect(() => {
    if (isOpen || !isCancelled.current) return;
    isCancelled.current = false;
    createRef.current?.focus();
  }, [isOpen]);

  /** The gate swaps the stored plan in for this block; the page title takes the focus. */
  useLayoutEffect(
    () => () => {
      if (isStored.current) focusPageTitle();
    },
    [],
  );

  /** The Goals the api refused: the page re-reads the eligible ones; the draft stays (AC-4). */
  function refreshGoals() {
    startRefresh(() => router.refresh());
  }

  function handleStored() {
    isStored.current = true;
    refreshGoals();
  }

  return {
    isOpen,
    createRef,
    open: () => setIsOpen(true),
    cancel: () => {
      isCancelled.current = true;
      setIsOpen(false);
    },
    handleStored,
    refreshGoals,
    discard: () => setIsOpen(false),
  };
}
