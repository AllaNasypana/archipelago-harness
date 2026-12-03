'use client';

import { useMutation } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useEffect, useLayoutEffect, useRef, useState, useTransition } from 'react';
import {
  dismissErrorToast,
  showErrorToast,
  type ErrorToastContent,
  type ToastId,
} from '@/components/ui/error-toast';
import { useSessionEndedRedirect } from '@/hooks/use-session-ended-redirect';
import { useI18n } from '@/features/i18n';
import { focusPageTitle } from '@/lib/utils/focus-page-title';
import { postGoalTransition } from '../requests/post-goal-transition';
import type { PendingGoalCall, GoalTransition } from '../types';

type UseGoalStateArgs = { id: string; archived: boolean };

/**
 * The Archive dialog and the Archive / Restore calls of Goal Details. The page is re-read after
 * every call; the dialog and the outcome are judged once, on the edge where that re-read ends,
 * against the `archived` flag the page then shows (ADR-016 §6, D-03-28).
 */
export function useGoalState({ id, archived }: UseGoalStateArgs) {
  const router = useRouter();
  const { messages } = useI18n();
  const text = messages.goals.details;
  const redirectIfEnded = useSessionEndedRedirect();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [hasArchiveError, setHasArchiveError] = useState(false);
  const [isRefreshing, startRefresh] = useTransition();
  const archiveButton = useRef<HTMLButtonElement | null>(null);
  const isLocked = useRef(false);
  /** Counts the times Activity hid the page: an outcome of an earlier visit is dropped. */
  const visit = useRef(0);
  const pending = useRef<PendingGoalCall | null>(null);
  const wasRefreshing = useRef(false);
  const closeToTitle = useRef(false);
  const toastId = useRef<ToastId | null>(null);

  const mutation = useMutation({
    mutationFn: (action: GoalTransition) => postGoalTransition(id, action, redirectIfEnded),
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
    setDialogOpen(false);
    setHasArchiveError(false);
    focusPageTitle();
  }

  /** Activity keeps the page after the navigation away from it: it comes back closed and idle. */
  useLayoutEffect(() => {
    return () => {
      visit.current += 1;
      pending.current = null;
      wasRefreshing.current = false;
      setDialogOpen(false);
      setHasArchiveError(false);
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
    if (call.outcome === 'done' || !archived) focusPageTitle();
  }, [isRefreshing, archived, text]);

  /** The lock is set synchronously and held until the re-read ends: a disabled button alone cannot stop two calls. */
  async function run(action: GoalTransition) {
    if (isLocked.current || pending.current) return;
    isLocked.current = true;
    const startedIn = visit.current;
    try {
      clearToast();
      setHasArchiveError(false);
      const result = await mutation.mutateAsync(action);
      if (startedIn !== visit.current || result.kind === 'session_ended') return;
      const outcome = result.kind;
      if (outcome === 'unexpected') {
        if (action === 'archive') setHasArchiveError(true);
        else showToast({ tone: 'destructive', title: messages.errors.unexpected });
      } else if (outcome === 'project_archived' && action === 'restore') {
        showToast({ tone: 'warning', title: text.restoreProjectArchived });
      }
      pending.current = { action, outcome };
      startRefresh(() => router.refresh());
    } finally {
      isLocked.current = false;
    }
  }

  function onCloseFocus(event: Event) {
    event.preventDefault();
    if (closeToTitle.current) {
      closeToTitle.current = false;
      focusPageTitle();
    } else if (archiveButton.current) {
      archiveButton.current.focus();
    } else {
      focusPageTitle();
    }
  }

  return {
    dialogOpen,
    openDialog: () => {
      setHasArchiveError(false);
      setDialogOpen(true);
    },
    closeDialog: () => setDialogOpen(false),
    archive: () => run('archive'),
    restore: () => run('restore'),
    isBusy: mutation.isPending || isRefreshing,
    hasArchiveError,
    archiveButton,
    onCloseFocus,
  };
}
