'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent } from 'react';
import {
  dismissErrorToast,
  showErrorToast,
  type ErrorToastContent,
  type ToastId,
} from '@/components/ui/error-toast';
import { useRefreshTransition } from '@/hooks/use-refresh-transition';
import { useSessionEndedRedirect } from '@/hooks/use-session-ended-redirect';
import { useI18n } from '@/features/i18n';
import { focusPageTitle } from '@/lib/utils/focus-page-title';
import { GOAL_LIST_QUERY_KEY } from '@/lib/utils/goal-list-query-key';
import { PROJECTS_QUERY_KEY } from '@/lib/utils/projects-query-key';
import { CONTRIBUTIONS_QUERY_KEY } from '../constants';
import { postRestoreGoal } from '../requests/post-restore-goal';
import { postRestoreProject } from '../requests/post-restore-project';
import type { RestoreContributionValue, RestoreOutcome, RestoreRow, RestoreTarget } from '../types';

/**
 * A row's Restore Goal / Restore Project call. The lists and the page are re-read after every
 * call but a session end; the outcome is judged once on the edge where that re-read ends
 * (ADR-016 §6, FR-049).
 */
export function useRestoreContributionState(): RestoreContributionValue {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { messages } = useI18n();
  const redirectIfEnded = useSessionEndedRedirect();
  const [pending, setPending] = useState<RestoreContributionValue['pending']>(null);
  const [isRefreshing, startRefresh] = useRefreshTransition();
  const isLocked = useRef(false);
  /** Counts the times Activity hid the page: an outcome of an earlier visit is dropped. */
  const visit = useRef(0);
  const outcome = useRef<RestoreOutcome['kind'] | null>(null);
  const clicked = useRef<HTMLElement | null>(null);
  const wasRefreshing = useRef(false);
  const toastId = useRef<ToastId | null>(null);

  const mutation = useMutation({
    mutationFn: ({ row, target }: { row: RestoreRow; target: RestoreTarget }) =>
      target === 'goal'
        ? postRestoreGoal(row.goal.id, redirectIfEnded)
        : postRestoreProject(row.project.id, redirectIfEnded),
    onSettled: async (result: RestoreOutcome | undefined) => {
      if (result?.kind === 'session_ended') return;
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: CONTRIBUTIONS_QUERY_KEY }),
        queryClient.invalidateQueries({ queryKey: GOAL_LIST_QUERY_KEY }),
        queryClient.invalidateQueries({ queryKey: PROJECTS_QUERY_KEY }),
      ]);
    },
  });
  const { reset: resetMutation } = mutation;

  /** Shown directly, not through `useErrorToast`: it must outlive the re-read. */
  function showToast(content: ErrorToastContent) {
    toastId.current = showErrorToast(content);
  }

  function clearToast() {
    if (toastId.current !== null) dismissErrorToast(toastId.current);
    toastId.current = null;
  }

  function clearCall() {
    outcome.current = null;
    wasRefreshing.current = false;
    isLocked.current = false;
    setPending(null);
  }

  /** Activity keeps the page after the navigation away from it: it comes back idle. */
  useLayoutEffect(() => {
    return () => {
      visit.current += 1;
      clearCall();
      resetMutation();
    };
  }, [resetMutation]);

  /** Acts once, on the edge where the re-read that followed a call ends. */
  useEffect(() => {
    if (isRefreshing) {
      wasRefreshing.current = true;
      return;
    }
    if (!wasRefreshing.current) return;
    const kind = outcome.current;
    const element = clicked.current;
    clearCall();
    if (kind === 'project_archived') {
      showToast({
        tone: 'warning',
        title: messages.contributions.list.restriction.projectArchivedToast,
      });
    } else if (kind === 'unexpected') {
      showToast({ tone: 'destructive', title: messages.errors.unexpected });
    }
    // Both outcomes always replace the clicked button, though the rows may render after this edge.
    const replacesButton = kind === 'restored' || kind === 'project_archived';
    if (replacesButton || !element?.isConnected) focusPageTitle();
  }, [isRefreshing, messages]);

  /** The lock is set synchronously: a disabled button alone cannot stop two calls. */
  async function run(row: RestoreRow, target: RestoreTarget, element: HTMLElement) {
    if (isLocked.current) return;
    isLocked.current = true;
    clearToast();
    clicked.current = element;
    setPending({ rowId: row.id, target });
    const startedIn = visit.current;
    const result = await mutation.mutateAsync({ row, target });
    if (startedIn !== visit.current) return;
    if (result.kind === 'session_ended') return clearCall();
    // Offline, a re-read is a full page load: the failure shows at once, on the page as it is.
    if (result.kind === 'unexpected' && !navigator.onLine) {
      showToast({ tone: 'destructive', title: messages.errors.unexpected });
      return clearCall();
    }
    outcome.current = result.kind;
    startRefresh(() => router.refresh());
  }

  return {
    pending,
    restore: (row, target, event: MouseEvent<HTMLElement>) => {
      void run(row, target, event.currentTarget);
    },
  };
}
