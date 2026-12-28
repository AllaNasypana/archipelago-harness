'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useRefreshTransition } from '@/hooks/use-refresh-transition';
import { useSessionEndedRedirect } from '@/hooks/use-session-ended-redirect';
import { CONTRIBUTIONS_QUERY_KEY } from '@/lib/utils/contributions-query-key';
import { focusPageTitle } from '@/lib/utils/focus-page-title';
import { FINALIZE_OUTCOME_SLOT_ID, PAST_WEEKS_QUERY_KEY } from '../constants';
import { postFinalizeWeek } from '../requests/post-finalize-week';
import type {
  FinalizableAnswers,
  FinalizeAnswer,
  FinalizeAttempt,
  FinalizeDialogState,
  FinalizeSender,
  FinalizeReview,
  FinalizeWeekBody,
  UseFinalizeWeek,
} from '../types';
import { finalizeOutcomeOf } from '../utils/finalize-outcome';
import { finalizeRowStateOf } from '../utils/finalize-state';

/**
 * The Finalize row, its dialog and what became of the last confirmation. A call is followed by a
 * re-read of the page and then of the answers; the outcome is judged once, on what they show
 * (ADR-016 §6). Without a review to judge it on, it waits for the next one that is read.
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
  const [attempt, setAttempt] = useState<FinalizeAttempt | null>(null);
  /** From the outcome to the closing of the dialog: a banner added before is not announced. */
  const [isClosing, setIsClosing] = useState(false);
  const [slot, setSlot] = useState<Element | null>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const isClosedByOutcome = useRef(false);
  const isLocked = useRef(false);
  const isLeft = useRef(false);
  const wasRefreshing = useRef(false);
  /** Set from the call to the end of the re-read that follows it. */
  const pending = useRef<{ sender: FinalizeSender; answer: FinalizeAnswer } | null>(null);
  /** An attempt that waits for a review other than the one it settled on. */
  const waiting = useRef<{ review: FinalizeReview | null; answer: FinalizeAnswer } | null>(null);
  const latestReview = useRef(review);

  const outcome = finalizeOutcomeOf({
    attempt,
    review,
    answersVersion: finalization.answersVersion,
    saveState: finalization.saveState,
  });
  // What was seen once stays: a change counts as a refusal, a load error ends the offline banner.
  if (attempt?.answer === 'failed' && outcome.kind === 'conflict') {
    setAttempt({ ...attempt, answer: 'refused' });
  } else if (attempt?.isOffline && !review) {
    setAttempt({ ...attempt, isOffline: false });
  }
  const isRetrying = attempt !== null && attempt.isRetry && attempt.isPending;
  const isSettled = attempt !== null && !attempt.isPending;
  const hidesUnread = attempt?.answer === 'refused' && attempt.judged !== null;
  const rowState = finalizeRowStateOf({
    reviewStatus: review?.status ?? null,
    isConfirmed: finalization.isConfirmed,
    answersVersion: hidesUnread && finalization.isUnread ? null : finalization.answersVersion,
    saveState: finalization.saveState,
    isRetrying,
    outcome: outcome.kind,
  });
  // A dialog not yet confirmed has nothing to confirm once the week is finalized or unread.
  if (dialog?.step === 'open' && review?.status !== 'pending') setDialog(null);

  const { mutateAsync } = useMutation({
    mutationFn: (body: FinalizeWeekBody) => postFinalizeWeek(week, body, redirectIfEnded),
    // Here, so that it runs also after the page is left.
    onSettled: (result) => {
      if (result?.kind === 'session_ended') return;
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

  useLayoutEffect(() => {
    latestReview.current = review;
  });

  function settle({
    sender,
    answer,
    isFinalized,
    isOffline,
    judged,
  }: {
    sender: FinalizeSender;
    answer: FinalizeAnswer;
    isFinalized: boolean;
    isOffline: boolean;
    judged: FinalizeAttempt['judged'];
  }) {
    isLocked.current = false;
    finalization.release();
    setAttempt((last) =>
      isFinalized || !last || answer === 'finalized'
        ? null
        : { ...last, isPending: false, answer, isOffline, judged },
    );
    if (sender === 'dialog') {
      isClosedByOutcome.current = true;
      setIsClosing(true);
      setDialog(null);
    } else if (sender === 'retry') {
      focusPageTitle();
    }
  }

  async function judge(sender: FinalizeSender, answer: FinalizeAnswer) {
    const isFinalized = answer === 'finalized' || review?.status === 'finalized';
    if (!isFinalized && !review) {
      waiting.current = { review: null, answer };
      return settle({ sender, answer, isFinalized, isOffline: false, judged: null });
    }
    // Also after a finalized call: a read since then may have cleared its mark on the answers.
    if (isFinalized) finalization.confirm();
    // Marked first, so that a read begun before this one does not count.
    else finalization.markUnread();
    const read = await finalization.readAgain();
    if (isLeft.current || read?.kind === 'session_ended') return;
    const judged = { answersVersion: read?.kind === 'answers' ? read.answers.version : null };
    settle({ sender, answer, isFinalized, isOffline: false, judged });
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
    if (call) void judge(call.sender, call.answer);
  });

  /** Judges a waiting attempt on the next review, whoever read it. */
  useEffect(() => {
    const waited = waiting.current;
    if (!waited || !review || review === waited.review) return;
    waiting.current = null;
    void judge(null, waited.answer);
  });

  async function send(sender: 'dialog' | 'retry', confirmation: FinalizeWeekBody) {
    // Set synchronously: two presses send one call.
    isLocked.current = true;
    waiting.current = null;
    finalization.hold();
    setAttempt({
      confirmation,
      isRetry: sender === 'retry',
      isPending: true,
      answer: null,
      isOffline: false,
      isEdited: false,
      judged: null,
    });
    const { kind } = await mutateAsync(confirmation);
    if (kind === 'session_ended') return;
    if (kind === 'finalized') finalization.confirm();
    if (isLeft.current) return;
    // Offline a refresh would load the whole page again (web-patterns §13).
    if (!navigator.onLine) {
      if (kind !== 'finalized') waiting.current = { review: latestReview.current, answer: kind };
      const isFinalized = kind === 'finalized';
      return settle({ sender, answer: kind, isFinalized, isOffline: true, judged: null });
    }
    pending.current = { sender, answer: kind };
    startRefresh(() => router.refresh());
  }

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

  function confirm() {
    if (dialog?.step !== 'open' || isLocked.current) return;
    // From the row, not the document: a page that Activity hides has a slot of its own.
    const page = buttonRef.current?.closest('section')?.parentElement;
    setSlot(page?.querySelector(`#${FINALIZE_OUTCOME_SLOT_ID}`) ?? null);
    setDialog({ ...dialog, step: 'finalizing' });
    void send('dialog', dialog.confirmation);
  }

  function retry() {
    // The button is only `aria-disabled`, so a press while it is busy arrives.
    if (rowState !== 'retry' || !attempt || isLocked.current) return;
    void send('retry', attempt.confirmation);
  }

  function onCloseFocus(event: Event) {
    event.preventDefault();
    const isByOutcome = isClosedByOutcome.current;
    isClosedByOutcome.current = false;
    setIsClosing(false);
    if (isLeft.current) return;
    if (!isByOutcome && buttonRef.current) buttonRef.current.focus();
    else focusPageTitle();
  }

  return {
    rowState,
    dialog,
    open,
    cancel: () => setDialog(null),
    confirm,
    retry,
    onCloseFocus,
    buttonRef,
    banner: isClosing ? null : outcome.banner,
    slot,
    isRetrying,
    isAwaiting: isSettled && !attempt.judged && review?.status === 'finalized',
    hidesUnread,
    noteEdit: () =>
      setAttempt((last) => (last && !last.isPending ? { ...last, isEdited: true } : last)),
  };
}
