'use client';

import { useMutation } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { useRefreshTransition } from '@/hooks/use-refresh-transition';
import { useRereadHold } from '@/hooks/use-reread-hold';
import { useSessionClearRedirect } from '@/hooks/use-session-clear-redirect';
import { useSessionEndedRedirect } from '@/hooks/use-session-ended-redirect';
import { isSigningOut } from '@/lib/utils/running-saves';
import { AUTOSAVE_DELAY_MS } from '../constants';
import { getWeekAnswers } from '../requests/get-week-answers';
import { putWeekAnswers } from '../requests/put-week-answers';
import type {
  AnswerField,
  ReadAnswersOutcome,
  SaveAnswersOutcome,
  UseAnswersAutosave,
  WeekAnswers,
} from '../types';
import { createAnswersAutosave } from '../utils/answers-autosave';

/**
 * The fields of one opening that save themselves: after a second without typing, on blur and when
 * the page or the document is left. Text still to be saved holds the page re-read.
 */
export function useAnswersAutosave({
  week,
  outcome,
  isFinalized,
}: {
  week: string;
  outcome: ReadAnswersOutcome | undefined;
  isFinalized: boolean;
}): UseAnswersAutosave {
  const router = useRouter();
  const redirectAfterSave = useSessionEndedRedirect();
  const redirectAfterRead = useSessionClearRedirect();
  const [, startRefresh] = useRefreshTransition();
  const { mutateAsync } = useMutation({
    mutationFn: async (answers: WeekAnswers): Promise<SaveAnswersOutcome> => {
      const saved = await putWeekAnswers(
        week,
        answers,
        (body) => !isSigningOut() && redirectAfterSave(body),
      );
      if (saved.kind !== 'stale') return saved;
      const read = await getWeekAnswers(week, (body) => !isSigningOut() && redirectAfterRead(body));
      if (read.kind === 'session_ended') return read;
      return { kind: 'stale', current: read.kind === 'answers' ? read.answers : null };
    },
  });
  const [store] = useState(() =>
    createAnswersAutosave({
      send: mutateAsync,
      // Offline a refresh would load the whole page again (web-patterns §13).
      onLocked: () => {
        if (navigator.onLine) startRefresh(() => router.refresh());
      },
    }),
  );
  const snapshot = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);
  const timer = useRef<number | undefined>(undefined);
  const { status } = snapshot;

  useRereadHold(status === 'waiting' || status === 'saving' || status === 'failed');

  useEffect(() => {
    if (outcome?.kind === 'answers') store.receive(outcome.answers);
  }, [outcome, store]);

  // A layout effect: a Load that ends before a passive one would still replace the text.
  useLayoutEffect(() => {
    if (isFinalized) store.markFinalized();
  }, [isFinalized, store]);

  // A layout cleanup runs when Activity hides the page, and when it unmounts.
  useLayoutEffect(() => {
    store.enter();
    return () => store.leave();
  }, [store]);

  useEffect(() => {
    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') store.flush();
    };
    window.addEventListener('pagehide', store.flush);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.removeEventListener('pagehide', store.flush);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [store]);

  function change(field: AnswerField, text: string) {
    window.clearTimeout(timer.current);
    store.change(field, text);
    timer.current = window.setTimeout(store.flush, AUTOSAVE_DELAY_MS);
  }

  return {
    ...snapshot,
    change,
    flush: store.flush,
    retry: store.retry,
    takeLatest: store.takeLatest,
  };
}
