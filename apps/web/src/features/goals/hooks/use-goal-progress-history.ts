'use client';

import { formatInteger, formatMessage, useI18n } from '@/features/i18n';
import { usePagedList } from '@/hooks/use-paged-list';
import { useSessionClearRedirect } from '@/hooks/use-session-clear-redirect';
import type { UseGoalProgressHistory } from '../types';
import {
  GoalProgressEventsReadError,
  goalProgressEventsQueryOptions,
} from '../utils/goal-progress-events-query';

/** A Goal's Progress History through `usePagedList`; the count is rows shown of the last total. */
export function useGoalProgressHistory(goalId: string): UseGoalProgressHistory {
  const { locale, messages } = useI18n();
  const redirectIfEnded = useSessionClearRedirect();
  const { items, totalCount, view, loadMore, retry, rootRef } = usePagedList({
    queryOptions: goalProgressEventsQueryOptions(goalId, redirectIfEnded),
    focusKey: goalId,
    isSessionEnded: (error) =>
      error instanceof GoalProgressEventsReadError && error.kind === 'session_ended',
  });
  const countText =
    view === 'rows' && totalCount !== null
      ? formatMessage(messages.goals.details.history.count, {
          shown: formatInteger(locale, items.length),
          total: formatInteger(locale, totalCount),
        })
      : null;

  return { view, events: items, loadMore, retry, rootRef, countText };
}
