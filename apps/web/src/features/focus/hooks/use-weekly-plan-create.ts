'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useLeaveGuard } from '@/hooks/use-leave-guard';
import { useRefreshTransition } from '@/hooks/use-refresh-transition';
import { useRereadHold } from '@/hooks/use-reread-hold';
import { focusPageTitle } from '@/lib/utils/focus-page-title';
import { isSameCarry, rereadCarry } from '../utils/reread-carry';
import { useLostFocus } from './use-lost-focus';
import { guardWith, isHeldBlock } from '../utils/create-guard';
import type { CarryForward, CreateBlock, Guard, RereadState, Swap } from '../types';

/**
 * The Empty ↔ form switch of a plannable week, the carried draft the page opens on, the Load error
 * and every re-read of the carry (US-06-09-web AC-1 to AC-4, AC-7), and the re-read after the plan
 * is stored.
 */
export function useWeeklyPlanCreate(carry: CarryForward | null) {
  const router = useRouter();
  const { remarkSentinel, leave } = useLeaveGuard();
  const [isRefreshing, startRefresh] = useRefreshTransition();
  const [state, setState] = useState<RereadState>(() => {
    const { block: first, latest: read } = rereadCarry(
      { block: { kind: 'failed' }, latest: null },
      carry,
      false,
    );
    return { block: first, latest: read };
  });
  const [guard, setGuard] = useState<Guard>({ isDirty: false, isSaving: false });
  const [draftKey, setDraftKey] = useState(0);
  const [swap, setSwap] = useState<Swap>({ count: 0, isOffer: false });
  const { block, latest } = state;
  const isHeld = isHeldBlock(block, guard);
  const [seen, setSeen] = useState({ carry, wasHeld: isHeld });
  const isOpen = block.kind === 'create' || block.kind === 'carried';
  const createRef = useRef<HTMLButtonElement>(null);
  const isCancelled = useRef(false);
  const isStored = useRef(false);
  const isStarting = useRef(false);
  const live = useRef({ block, latest, isSaving: guard.isSaving });
  const handledSwap = useRef(0);
  const hasLostFocus = useLostFocus();
  useRereadHold(isHeld);

  /** A carry read arrives, or the hold of a page-opened draft ends: the Re-read table applies. */
  const isArrival = !isSameCarry(carry, seen.carry) || (carry === null && block.kind === 'empty');
  if (isArrival || isHeld !== seen.wasHeld) {
    setSeen({ carry, wasHeld: isHeld });
    const read = isArrival ? carry : latest;
    if ((isArrival || (seen.wasHeld && !isHeld)) && (isArrival || read)) {
      const next = rereadCarry(state, read, isHeld);
      setState({ block: next.block, latest: next.latest });
      if (next.block !== block) setDraftKey((key) => key + 1);
      if (next.swap) {
        setSwap({
          count: swap.count + 1,
          isOffer: block.kind === 'empty' && next.block.kind === 'empty',
        });
      }
    }
  }

  useLayoutEffect(() => {
    live.current = { block, latest, isSaving: guard.isSaving };
  });

  /** A swap that removed the element holding the focus moves it on (US-06-09-web AC-2, AC-7). */
  useLayoutEffect(() => {
    if (swap.count === handledSwap.current) return;
    handledSwap.current = swap.count;
    if (!hasLostFocus()) return;
    if (swap.isOffer && createRef.current) createRef.current.focus();
    else focusPageTitle();
  }, [swap, hasLostFocus]);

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

  /** Activity hides the page: a carried plan opens it again as the page first did (AC-4). */
  useLayoutEffect(
    () => () => {
      const { block: last, latest: read, isSaving } = live.current;
      const baseline = read?.carried;
      if (last.kind === 'failed' || isSaving || isStored.current || !baseline) return;
      setState({ block: { kind: 'carried', baseline, isPageOpened: true }, latest: read });
      setDraftKey((key) => key + 1);
      setGuard({ isDirty: false, isSaving: false });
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

  function show(next: CreateBlock) {
    setState((current) => ({ ...current, block: next }));
    setDraftKey((key) => key + 1);
  }

  async function startEmpty() {
    if (isStarting.current || live.current.isSaving) return;
    isStarting.current = true;
    try {
      await leave();
      if (!live.current.isSaving && live.current.block.kind === 'carried') show({ kind: 'create' });
    } finally {
      isStarting.current = false;
    }
  }

  return {
    block,
    latest,
    isOpen,
    draftKey,
    isSaving: guard.isSaving,
    createRef,
    setSaving: (isSaving: boolean) => setGuard((current) => guardWith(current, { isSaving })),
    setDirty: (isDirty: boolean) => setGuard((current) => guardWith(current, { isDirty })),
    open: () => show({ kind: 'create' }),
    carryForward: () => {
      const baseline = latest?.carried;
      if (baseline) show({ kind: 'carried', baseline, isPageOpened: false });
    },
    startEmpty,
    cancel: () => {
      isCancelled.current = true;
      setState((current) => ({ ...current, block: { kind: 'empty' } }));
    },
    handleStored,
    refreshGoals,
    discard: () => setState((current) => ({ ...current, block: { kind: 'empty' } })),
  };
}
