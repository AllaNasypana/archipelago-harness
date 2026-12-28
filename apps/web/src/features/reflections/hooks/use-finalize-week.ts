'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useRefreshTransition } from '@/hooks/use-refresh-transition';
import { useSessionEndedRedirect } from '@/hooks/use-session-ended-redirect';
import { CONTRIBUTIONS_QUERY_KEY } from '@/lib/utils/contributions-query-key';
import { focusPageTitle } from '@/lib/utils/focus-page-title';
import { PAST_WEEKS_QUERY_KEY } from '../constants';
import { postFinalizeWeek } from '../requests/post-finalize-week';
import type {
  FinalizableAnswers,
  FinalizeDialogState,
  FinalizeReview,
  FinalizeWeekBody,
  FinalizeWeekOutcome,
  UseFinalizeWeek,
} from '../types';
import { finalizeRowStateOf } from '../utils/finalize-state';

/**
 * The Finalize row and its dialog. The call is followed by a re-read of the page and then of the
 * answers; the outcome is judged once, on what they show (ADR-016 §6).
 */
export function useFinalizeWeek({
  week,
  review,
  finalization,
}: {
  week: string;
  review: FinalizeReview | null;
  finalization: FinalizableAnswers;
}): UseFinalizeWeek {
  const router = useRouter();
  const queryClient = useQueryClient();
  const redirectIfEnded = useSessionEndedRedirect();
  const [isRefreshing, startRefresh] = useRefreshTransition();
  const [dialog, setDialog] = useState<FinalizeDialogState | null>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const isLocked = useRef(false);
  const isLeft = useRef(false);
  const wasRefreshing = useRef(false);
  /** Set from the call to the end of the re-read that follows it. */
  const pending = useRef<FinalizeWeekOutcome | null>(null);
  const rowState = finalizeRowStateOf({
    reviewStatus: review?.status ?? null,
    isConfirmed: finalization.isConfirmed,
    answersVersion: finalization.answersVersion,
    saveState: finalization.saveState,
  });
  // A dialog not yet confirmed has nothing to confirm once the week is finalized or unread.
  if (dialog?.step === 'open' && review?.status !== 'pending') setDialog(null);

  const { mutateAsync } = useMutation({
    mutationFn: (body: FinalizeWeekBody) => postFinalizeWeek(week, body, redirectIfEnded),
    // Here, so that it runs also after the page is left.
    onSettled: (outcome) => {
      if (outcome?.kind === 'session_ended') return;
      void queryClient.invalidateQueries({ queryKey: PAST_WEEKS_QUERY_KEY });
      void queryClient.invalidateQueries({ queryKey: CONTRIBUTIONS_QUERY_KEY });
    },
  });

  // Activity hides a left page: its outcome moves no focus and re-reads nothing.
  useLayoutEffect(() => {
    isLeft.current = false;
    return () => {
      isLeft.current = true;
    };
  }, []);

  function end(isFinalized: boolean) {
    isLocked.current = false;
    setDialog((shown) => (isFinalized || !shown ? null : { ...shown, step: 'error' }));
    finalization.release();
  }

  async function judge(call: FinalizeWeekOutcome) {
    const isFinalized = call.kind === 'finalized' || review?.status === 'finalized';
    // Also after a finalized call: a read since then may have cleared its mark on the answers.
    if (isFinalized) finalization.confirm();
    const read = await finalization.readAgain();
    if (isLeft.current || read?.kind === 'session_ended') return;
    end(isFinalized);
  }

  /** Acts once, on the edge where the re-read of the page ends, with the review it brought. */
  useEffect(() => {
    if (isRefreshing) {
      wasRefreshing.current = true;
      return;
    }
    if (!wasRefreshing.current) return;
    wasRefreshing.current = false;
    const call = pending.current;
    pending.current = null;
    if (call) void judge(call);
  });

  // The confirm button is gone with the error.
  const step = dialog?.step;
  useEffect(() => {
    if (step === 'error') cancelRef.current?.focus();
  }, [step]);

  function open() {
    if (rowState !== 'ready' || !review || finalization.answersVersion === null) return;
    setDialog({
      step: 'open',
      confirmation: {
        reviewVersion: review.reviewVersion,
        answersVersion: finalization.answersVersion,
      },
      weekStart: review.weekStart,
      weekEnd: review.weekEnd,
    });
  }

  async function confirm() {
    if (dialog?.step !== 'open' || isLocked.current) return;
    // Set synchronously: two presses send one call.
    isLocked.current = true;
    finalization.hold();
    setDialog({ ...dialog, step: 'finalizing' });
    const call = await mutateAsync(dialog.confirmation);
    if (call.kind === 'session_ended') return;
    if (call.kind === 'finalized') finalization.confirm();
    if (isLeft.current) return;
    // Offline a refresh would load the whole page again (web-patterns §13).
    if (!navigator.onLine) return end(call.kind === 'finalized');
    pending.current = call;
    startRefresh(() => router.refresh());
  }

  function onCloseFocus(event: Event) {
    event.preventDefault();
    if (isLeft.current) return;
    if (buttonRef.current) buttonRef.current.focus();
    else focusPageTitle();
  }

  return {
    rowState,
    dialog,
    open,
    cancel: () => setDialog(null),
    confirm: () => void confirm(),
    onCloseFocus,
    buttonRef,
    cancelRef,
  };
}
