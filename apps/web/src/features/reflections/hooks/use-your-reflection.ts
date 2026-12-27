'use client';

import { useRef, useState } from 'react';
import type { UseYourReflection } from '../types';
import { useAnswersAutosave } from './use-answers-autosave';
import { useWeekAnswers } from './use-week-answers';

/** Your Reflection of one opening of a week; `status` is the review's, `null` when it failed. */
export function useYourReflection({
  week,
  status,
}: {
  week: string;
  status: 'pending' | 'finalized' | null;
}): UseYourReflection {
  // A re-read that fails keeps the section as the review last had it.
  const [lastStatus, setLastStatus] = useState(status);
  if (status !== null && status !== lastStatus) setLastStatus(status);
  const weekStatus = status ?? lastStatus;
  const read = useWeekAnswers({ week, isEnabled: weekStatus === 'pending' });
  const autosave = useAnswersAutosave({
    week,
    outcome: read.outcome,
    isFinalized: weekStatus === 'finalized',
  });
  const headingRef = useRef<HTMLHeadingElement>(null);
  const isUnsaved = autosave.status !== 'untouched' && autosave.status !== 'saved';

  async function loadLatest() {
    const latest = await read.readAgain();
    if (latest?.kind === 'answers') autosave.takeLatest(latest.answers);
    // A failure counts only while the conflict is still shown.
    else if (latest?.kind === 'failed' && autosave.takeLatest(null)) return 'failed';
    return 'done';
  }

  return {
    isShown: weekStatus === 'pending' || (weekStatus === 'finalized' && isUnsaved),
    status: autosave.status,
    isRetrying: autosave.isRetrying,
    answers: autosave.answers,
    loadError:
      read.outcome?.kind === 'failed' ? { onRetry: read.retry, isPending: read.isPending } : null,
    change: autosave.change,
    flush: autosave.flush,
    retry: autosave.retry,
    loadLatest,
    headingRef,
  };
}
