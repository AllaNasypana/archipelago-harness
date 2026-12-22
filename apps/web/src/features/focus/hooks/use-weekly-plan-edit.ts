'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useLeaveGuard } from '@/hooks/use-leave-guard';
import { useRefreshTransition } from '@/hooks/use-refresh-transition';
import { useRereadHold } from '@/hooks/use-reread-hold';
import { useStaleEdit } from '@/hooks/use-stale-edit';
import type { PlanVersion } from '@/lib/api/get-weekly-plan';
import type { EligibleGoal } from '@/lib/api/list-eligible-goals';
import { focusPageTitle } from '@/lib/utils/focus-page-title';
import type { EditSession, PlanEdit } from '../types';

/**
 * The read ↔ edit switch of a confirmed plan and every re-read of it: the page re-reads after a
 * save, after refused Goals and after a conflict. The form works on the version it opened; the
 * live `plan` only moves on. An outcome that arrives after its Edit ended only re-reads the page
 * (US-06-07-web AC-1 to AC-7).
 */
export function useWeeklyPlanEdit(plan: PlanVersion, eligibleGoals: EligibleGoal[] | null) {
  const router = useRouter();
  const [session, setSession] = useState<EditSession | null>(null);
  const [held, setHeld] = useState(eligibleGoals);
  const [isRefreshing, startRefresh] = useRefreshTransition();
  const { remarkSentinel } = useLeaveGuard();
  const stale = useStaleEdit(plan.version);
  const { onSubmitStart } = stale;
  const editRef = useRef<HTMLButtonElement>(null);
  const liveSession = useRef<EditSession | null>(null);
  const isCancelled = useRef(false);
  const isSaved = useRef(false);
  const opened = session?.plan ?? null;
  const isOpen = session !== null;
  useRereadHold(isOpen);

  /** The last Goals the page read: a re-read that brings none keeps the form's Select list. */
  if (eligibleGoals && eligibleGoals !== held) setHeld(eligibleGoals);

  function end() {
    liveSession.current = null;
    isSaved.current = false;
    setSession(null);
    stale.onSubmitStart();
  }

  /** Activity hides the page: the version-bound form closes with it. */
  useLayoutEffect(
    () => () => {
      liveSession.current = null;
      isSaved.current = false;
      setSession(null);
    },
    [],
  );

  /** Cancel puts Edit Plan back on the page, and the focus on it. */
  useEffect(() => {
    if (isOpen || !isCancelled.current) return;
    isCancelled.current = false;
    editRef.current?.focus();
  }, [isOpen]);

  /** A save is done once its re-read ends, also when the version did not move (order only). */
  useEffect(() => {
    if (isRefreshing || !isSaved.current) return;
    isSaved.current = false;
    liveSession.current = null;
    setSession(null);
    onSubmitStart();
    focusPageTitle();
  }, [isRefreshing, onSubmitStart]);

  /** Any re-read that ends may have dropped the sentinel the open draft keeps (AC-5, AC-6). */
  const isBusy = isRefreshing || stale.isRefreshing;
  const wasBusy = useRef(false);
  useEffect(() => {
    if (wasBusy.current && !isBusy) remarkSentinel();
    wasBusy.current = isBusy;
  }, [isBusy, remarkSentinel]);

  function reread() {
    startRefresh(() => router.refresh());
  }

  const isLive = () => session !== null && liveSession.current === session;

  const edit: PlanEdit = {
    current: opened ?? plan,
    isStale: stale.isStale,
    isRereading: stale.isRefreshing,
    onSaved: () => {
      if (isLive()) isSaved.current = true;
      reread();
    },
    onStale: () => {
      if (opened && isLive()) stale.onStale(opened.version);
      else reread();
    },
    onReload: () => {
      end();
      focusPageTitle();
    },
  };

  return {
    isOpen,
    opened,
    goals: held,
    editRef,
    edit,
    open: () => {
      const next = { plan };
      liveSession.current = next;
      isSaved.current = false;
      setSession(next);
      stale.onSubmitStart();
    },
    cancel: () => {
      end();
      if (eligibleGoals) isCancelled.current = true;
      else focusPageTitle();
    },
    /** The Goals the api refused: the page re-reads the eligible ones; the draft stays. */
    refreshGoals: reread,
    discard: end,
  };
}
