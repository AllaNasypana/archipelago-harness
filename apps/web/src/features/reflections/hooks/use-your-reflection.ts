'use client';

import { useRef, useState } from 'react';
import type { AnswerField, FinalizeReview, UseYourReflection } from '../types';
import { useAnswersAutosave } from './use-answers-autosave';
import { useFinalizeWeek } from './use-finalize-week';
import { useWeekAnswers } from './use-week-answers';

/**
 * Your Reflection of one opening of a week and its finalization; `review` is `null` when its read
 * failed.
 */
export function useYourReflection({
  week,
  review,
}: {
  week: string;
  review: FinalizeReview | null;
}): UseYourReflection {
  const status = review?.status ?? null;
  const [isHeld, setIsHeld] = useState(false);
  const [isConfirmed, setIsConfirmed] = useState(false);
  // A re-read that fails keeps the section as the review last had it.
  const [lastStatus, setLastStatus] = useState(status);
  if (!isHeld && status !== null && status !== lastStatus) setLastStatus(status);
  const reviewStatus = isHeld ? lastStatus : (status ?? lastStatus);
  const weekStatus = isConfirmed && !isHeld ? 'finalized' : reviewStatus;
  const read = useWeekAnswers({ week, isEnabled: weekStatus !== null });
  const autosave = useAnswersAutosave({
    week,
    // Held back while held; the latest read arrives at the release.
    outcome: isHeld ? undefined : read.outcome,
    isFinalized: weekStatus === 'finalized',
  });
  const headingRef = useRef<HTMLHeadingElement>(null);
  const isSettled = autosave.status === 'untouched' || autosave.status === 'saved';
  const isText = weekStatus === 'finalized' && isSettled;
  const finalize = useFinalizeWeek({
    week,
    review,
    finalization: {
      isConfirmed,
      answersVersion: autosave.answers?.version ?? null,
      saveState: autosave.status,
      hold: () => setIsHeld(true),
      confirm: () => {
        setIsConfirmed(true);
        read.markUnread();
      },
      isUnread: read.isUnread && isSettled,
      markUnread: read.markUnread,
      release: () => setIsHeld(false),
      readAgain: read.readAgain,
    },
  });
  const { isAwaiting, hidesUnread, noteEdit } = finalize;
  // Answers not read again are never shown as final, nor after a refusal; unsaved text stays.
  const isUnread = read.isUnread && isSettled && !isHeld && (isText || hidesUnread);
  // A waiting attempt that met a finalized week shows nothing held until it has read the answers.
  const isHidden = isAwaiting && isSettled;

  async function loadLatest() {
    const latest = await read.readAgain();
    if (latest?.kind === 'answers') autosave.takeLatest(latest.answers);
    // A failure counts only while the conflict is still shown.
    else if (latest?.kind === 'failed' && autosave.takeLatest(null)) return 'failed';
    return 'done';
  }

  function change(field: AnswerField, text: string) {
    noteEdit();
    autosave.change(field, text);
  }

  return {
    isShown: weekStatus !== null,
    isText,
    status: autosave.status,
    isRetrying: autosave.isRetrying,
    answers: isUnread || isHidden ? null : autosave.answers,
    loadError:
      !isHidden && (isUnread || read.outcome?.kind === 'failed')
        ? { onRetry: read.retry, isPending: read.isPending }
        : null,
    change,
    flush: autosave.flush,
    retry: autosave.retry,
    loadLatest,
    headingRef,
    finalize,
  };
}
