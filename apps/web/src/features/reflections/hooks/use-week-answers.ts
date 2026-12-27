'use client';

import { useQuery } from '@tanstack/react-query';
import { useId } from 'react';
import { useSessionClearRedirect } from '@/hooks/use-session-clear-redirect';
import { savesEnded } from '@/lib/utils/running-saves';
import { getWeekAnswers } from '../requests/get-week-answers';
import type { ReadAnswersOutcome } from '../types';
import { weekAnswersKey } from '../utils/week-answers-key';

/**
 * The answers of a week as one opening reads them, after the saves still running. A failure is
 * data, so Try again keeps its block while it reads.
 */
export function useWeekAnswers({ week, isEnabled }: { week: string; isEnabled: boolean }): {
  outcome: ReadAnswersOutcome | undefined;
  retry: () => void;
  /** A new read, whose result goes to the caller. */
  readAgain: () => Promise<ReadAnswersOutcome | undefined>;
  isPending: boolean;
} {
  const openingId = useId();
  const redirectIfEnded = useSessionClearRedirect();
  const { data, isFetching, refetch } = useQuery({
    queryKey: weekAnswersKey(week, openingId),
    queryFn: async () => {
      // Here and not in the request: the read inside a save would wait for that save.
      await savesEnded();
      return getWeekAnswers(week, redirectIfEnded);
    },
    enabled: isEnabled,
    gcTime: 0,
    // Offline the read runs and fails at once, so Try again is offered instead of a paused read.
    networkMode: 'always',
  });

  return {
    outcome: data,
    retry: () => void refetch(),
    readAgain: async () => (await refetch()).data,
    isPending: isFetching,
  };
}
