'use client';

import { useRef, useState } from 'react';
import type { PastWeek, UseYourReflection } from '../types';
import { useAnswersAutosave } from './use-answers-autosave';
import { useWeekAnswers } from './use-week-answers';

/** Your Reflection of one opening of a week; `status` is the review's, `null` when it failed. */
export function useYourReflection({
  week,
  status,
}: {
  week: string;
  status: PastWeek['status'] | null;
}): UseYourReflection {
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
  const isText =
    weekStatus === 'finalized' && (autosave.status === 'untouched' || autosave.status === 'saved');
  // Answers not read again since the finalization are never shown as final.
  const isUnread = isText && !isHeld && read.isUnread;

  async function loadLatest() {
    const latest = await read.readAgain();
    if (latest?.kind === 'answers') autosave.takeLatest(latest.answers);
    // A failure counts only while the conflict is still shown.
    else if (latest?.kind === 'failed' && autosave.takeLatest(null)) return 'failed';
    return 'done';
  }

  return {
    isShown: weekStatus !== null,
    isText,
    status: autosave.status,
    isRetrying: autosave.isRetrying,
    answers: isUnread ? null : autosave.answers,
    loadError:
      isUnread || read.outcome?.kind === 'failed'
        ? { onRetry: read.retry, isPending: read.isPending }
        : null,
    change: autosave.change,
    flush: autosave.flush,
    retry: autosave.retry,
    loadLatest,
    headingRef,
    finalization: {
      isConfirmed,
      answersVersion: autosave.answers?.version ?? null,
      saveState: autosave.status,
      hold: () => setIsHeld(true),
      confirm: () => {
        setIsConfirmed(true);
        read.markUnread();
      },
      release: () => setIsHeld(false),
      readAgain: read.readAgain,
    },
  };
}
