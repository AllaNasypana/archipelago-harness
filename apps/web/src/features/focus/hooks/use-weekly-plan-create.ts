'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useRefreshTransition } from '@/hooks/use-refresh-transition';
import { useRereadHold } from '@/hooks/use-reread-hold';
import { focusPageTitle } from '@/lib/utils/focus-page-title';

/** The Empty ↔ form switch of a plannable week and the re-read after the plan is stored. */
export function useWeeklyPlanCreate() {
  const router = useRouter();
  const [, startRefresh] = useRefreshTransition();
  const [isOpen, setIsOpen] = useState(false);
  const createRef = useRef<HTMLButtonElement>(null);
  const isCancelled = useRef(false);
  const isStored = useRef(false);
  useRereadHold(isOpen);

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

  function handleStored() {
    isStored.current = true;
    startRefresh(() => router.refresh());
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
  };
}
