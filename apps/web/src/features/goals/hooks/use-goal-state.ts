'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  dismissErrorToast,
  showErrorToast,
  type ErrorToastContent,
  type ToastId,
} from '@/components/ui/error-toast';
import { useRefreshTransition } from '@/hooks/use-refresh-transition';
import { useSessionEndedRedirect } from '@/hooks/use-session-ended-redirect';
import { useI18n } from '@/features/i18n';
import { CONTRIBUTIONS_QUERY_KEY } from '@/lib/utils/contributions-query-key';
import { focusPageTitle } from '@/lib/utils/focus-page-title';
import { GOAL_LIST_QUERY_KEY } from '@/lib/utils/goal-list-query-key';
import { postGoalTransition } from '../requests/post-goal-transition';
import type { PendingGoalCall, GoalTransition, GoalTransitionOutcome } from '../types';

type UseGoalStateArgs = { id: string; archived: boolean; canComplete: boolean; canReopen: boolean };
type GoalDialog = 'archive' | 'complete';

/**
 * The Archive and Complete dialogs and the Archive / Restore / Complete / Reopen calls of Goal
 * Details. The page is re-read after every call; the dialog and the outcome are judged once, on
 * the edge where that re-read ends, against what the page then offers (ADR-016 §6, D-03-28).
 */
export function useGoalState({ id, archived, canComplete, canReopen }: UseGoalStateArgs) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { messages } = useI18n();
  const text = messages.goals.details;
  const redirectIfEnded = useSessionEndedRedirect();
  const [dialog, setDialog] = useState<GoalDialog | null>(null);
  const [hasDialogError, setHasDialogError] = useState(false);
  const [busyAction, setBusyAction] = useState<GoalTransition | null>(null);
  const [isRefreshing, startRefresh] = useRefreshTransition();
  const archiveButton = useRef<HTMLButtonElement | null>(null);
  const completeButton = useRef<HTMLButtonElement | null>(null);
  /** The dialog opened last: its trigger gets the focus back when it closes. */
  const lastDialog = useRef<GoalDialog | null>(null);
  const isLocked = useRef(false);
  /** Counts the times Activity hid the page: an outcome of an earlier visit is dropped. */
  const visit = useRef(0);
  const pending = useRef<PendingGoalCall | null>(null);
  const wasRefreshing = useRef(false);
  const closeToTitle = useRef(false);
  const toastId = useRef<ToastId | null>(null);

  const mutation = useMutation({
    mutationFn: (action: GoalTransition) => postGoalTransition(id, action, redirectIfEnded),
    onSettled: (outcome: GoalTransitionOutcome | undefined) => {
      if (outcome?.kind === 'session_ended') return;
      // A Contribution row carries its Goal's state: its Edit and Delete follow the transition.
      return Promise.all([
        queryClient.invalidateQueries({ queryKey: GOAL_LIST_QUERY_KEY }),
        queryClient.invalidateQueries({ queryKey: CONTRIBUTIONS_QUERY_KEY }),
      ]);
    },
  });
  const { reset: resetMutation } = mutation;

  /** Shown directly, not through `useErrorToast`: it must outlive a re-read that renders Not Found. */
  function showToast(content: ErrorToastContent) {
    toastId.current = showErrorToast(content);
  }

  function clearToast() {
    if (toastId.current !== null) dismissErrorToast(toastId.current);
    toastId.current = null;
  }

  function closeByHook() {
    closeToTitle.current = true;
    setDialog(null);
    setHasDialogError(false);
    focusPageTitle();
  }

  /** Activity keeps the page after the navigation away from it: it comes back closed and idle. */
  useLayoutEffect(() => {
    return () => {
      visit.current += 1;
      pending.current = null;
      wasRefreshing.current = false;
      setDialog(null);
      setHasDialogError(false);
      setBusyAction(null);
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
    wasRefreshing.current = false;
    setBusyAction(null);
    const call = pending.current;
    pending.current = null;
    if (!call) return;

    if (call.action === 'archive') {
      if (call.outcome === 'unexpected' && !archived) return; // the alert stays in the open dialog
      closeByHook();
      if (call.outcome === 'project_archived') {
        showToast({ tone: 'warning', title: text.archiveProjectArchived });
      } else if (call.outcome === 'unexpected') {
        showToast({ tone: 'destructive', title: text.archiveDialog.error });
      }
      return;
    }
    if (call.action === 'complete') {
      if (call.outcome === 'unexpected' && canComplete) return; // the alert stays in the open dialog
      closeByHook();
      if (call.outcome === 'project_archived') {
        showToast({ tone: 'warning', title: text.completeProjectArchived });
      } else if (call.outcome === 'goal_changed') {
        showToast({ tone: 'warning', title: text.goalChangedNotCompleted });
      } else if (call.outcome === 'unexpected') {
        showToast({ tone: 'destructive', title: text.completeDialog.error });
      }
      return;
    }
    const stillOffered = call.action === 'reopen' ? canReopen : archived;
    if (call.outcome === 'done' || !stillOffered) focusPageTitle();
  }, [isRefreshing, archived, canComplete, canReopen, text]);

  /** The lock is set synchronously and held until the re-read ends: a disabled button alone cannot stop two calls. */
  async function run(action: GoalTransition) {
    if (isLocked.current || pending.current) return;
    isLocked.current = true;
    const startedIn = visit.current;
    try {
      clearToast();
      setHasDialogError(false);
      setBusyAction(action);
      const result = await mutation.mutateAsync(action);
      if (startedIn !== visit.current || result.kind === 'session_ended') {
        if (startedIn === visit.current) setBusyAction(null);
        return;
      }
      const outcome = result.kind;
      const hasDialog = action === 'archive' || action === 'complete'; // its toast waits for the re-read
      if (outcome === 'unexpected') {
        if (hasDialog) setHasDialogError(true);
        else showToast({ tone: 'destructive', title: messages.errors.unexpected });
      } else if (!hasDialog) {
        if (outcome === 'project_archived') {
          showToast({
            tone: 'warning',
            title: action === 'restore' ? text.restoreProjectArchived : text.reopenProjectArchived,
          });
        } else if (outcome === 'goal_changed') {
          showToast({ tone: 'warning', title: text.goalChangedNotReopened });
        }
      }
      // Offline, a re-read is a full page load: the failure stays on the page as it is.
      if (outcome === 'unexpected' && !navigator.onLine) {
        setBusyAction(null);
        return;
      }
      pending.current = { action, outcome };
      startRefresh(() => router.refresh());
    } finally {
      isLocked.current = false;
    }
  }

  function onCloseFocus(event: Event) {
    event.preventDefault();
    const trigger = lastDialog.current === 'complete' ? completeButton : archiveButton;
    if (closeToTitle.current) {
      closeToTitle.current = false;
      focusPageTitle();
    } else if (trigger.current) {
      trigger.current.focus();
    } else {
      focusPageTitle();
    }
  }

  return {
    dialog,
    openDialog: (kind: GoalDialog) => {
      lastDialog.current = kind;
      setHasDialogError(false);
      setDialog(kind);
    },
    closeDialog: () => {
      setDialog(null);
      setHasDialogError(false);
    },
    archive: () => run('archive'),
    restore: () => run('restore'),
    complete: () => run('complete'),
    reopen: () => run('reopen'),
    isBusy: mutation.isPending || isRefreshing,
    busyAction,
    hasDialogError,
    archiveButton,
    completeButton,
    onCloseFocus,
  };
}
