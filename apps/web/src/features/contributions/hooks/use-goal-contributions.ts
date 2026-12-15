'use client';

import { useQuery } from '@tanstack/react-query';
import { formatDuration, formatPlural, useI18n } from '@/features/i18n';
import { useRetryLoad } from '@/hooks/use-retry-load';
import { useSessionClearRedirect } from '@/hooks/use-session-clear-redirect';
import type { GoalContributionsState } from '../types';
import { contributionTotalQueryOptions } from '../utils/contribution-total-query';
import { goalContributionsHref } from '../utils/goal-contributions-href';
import { latestContributionsQueryOptions } from '../utils/latest-contributions-query';
import { useShownOutcome } from './use-shown-outcome';

/**
 * The Contributions section of Goal Details: the Goal's total up to the api's today and its
 * newest entries. A failed read, or no today, is an Error whatever the other read holds; the end
 * of a session stays Loading while the page is replaced (AC-6). The Project only feeds the link;
 * the reads stay `{ goalId, to }`.
 */
export function useGoalContributions(
  goalId: string,
  projectId: string | null,
  today: string | null,
): GoalContributionsState {
  const { locale, messages } = useI18n();
  const redirectIfEnded = useSessionClearRedirect();
  const reload = useRetryLoad();
  const filters = { goalId, to: today ?? '' };
  const enabled = today !== null;
  const totalOptions = contributionTotalQueryOptions(filters, redirectIfEnded);
  const latestOptions = latestContributionsQueryOptions(filters, redirectIfEnded);
  const total = useQuery({ ...totalOptions, enabled });
  const latest = useQuery({ ...latestOptions, enabled });
  const totalData = useShownOutcome(totalOptions.queryKey, total);
  const latestData = useShownOutcome(latestOptions.queryKey, latest);

  const totalFailed = totalData?.kind === 'failed';
  const latestFailed = latestData?.kind === 'failed';
  if (today === null || totalFailed || latestFailed) {
    const refetchFailed = () => {
      if (totalFailed) void total.refetch();
      if (latestFailed) void latest.refetch();
    };
    return {
      view: 'error',
      retry:
        today === null
          ? { onRetry: reload.retry, isPending: reload.isPending }
          : {
              onRetry: refetchFailed,
              isPending: (totalFailed && total.isFetching) || (latestFailed && latest.isFetching),
            },
    };
  }

  if (totalData?.kind !== 'total') return { view: 'loading' };
  const { totalMinutes, count } = totalData.total;
  if (count === 0) return { view: 'empty' };
  if (latestData?.kind !== 'items') return { view: 'loading' };
  return {
    view: 'populated',
    totalText: formatDuration(locale, totalMinutes),
    countText: formatPlural(locale, messages.contributions.goalSection.count, count),
    entries: latestData.items,
    href: goalContributionsHref(locale, goalId, projectId, today),
  };
}
