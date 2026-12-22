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
import { postProjectTransition } from '../requests/post-project-transition';
import type { PendingCall, ProjectTransition, ProjectTransitionOutcome } from '../types';
import { focusPageTitle } from '@/lib/utils/focus-page-title';
import { GOAL_LIST_QUERY_KEY } from '@/lib/utils/goal-list-query-key';
import { PROJECTS_QUERY_KEY } from '@/lib/utils/projects-query-key';

type UseProjectStateArgs = { id: string; status: 'active' | 'archived' };

/**
 * The Archive dialog and the Archive / Restore calls of Project Details. The page is re-read after
 * every call; the dialog and the outcome are judged once, on the edge where that re-read ends,
 * against the `status` the page then shows (ADR-016 §6).
 */
export function useProjectState({ id, status }: UseProjectStateArgs) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { messages } = useI18n();
  const redirectIfEnded = useSessionEndedRedirect();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [hasArchiveError, setHasArchiveError] = useState(false);
  const [isRefreshing, startRefresh] = useRefreshTransition();
  const archiveButton = useRef<HTMLButtonElement | null>(null);
  const isLocked = useRef(false);
  /** Counts the times Activity hid the page: an outcome of an earlier visit is dropped. */
  const visit = useRef(0);
  const pending = useRef<PendingCall | null>(null);
  const wasRefreshing = useRef(false);
  const closedBySuccess = useRef(false);
  const toastId = useRef<ToastId | null>(null);

  const mutation = useMutation({
    mutationFn: (action: ProjectTransition) => postProjectTransition(id, action, redirectIfEnded),
    onSettled: (outcome: ProjectTransitionOutcome | undefined) => {
      if (outcome?.kind === 'session_ended') return;
      return Promise.all([
        queryClient.invalidateQueries({ queryKey: PROJECTS_QUERY_KEY }),
        queryClient.invalidateQueries({ queryKey: GOAL_LIST_QUERY_KEY }),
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
      if (!call.reached && status !== 'archived') return; // the alert stays in the open dialog
      closedBySuccess.current = true;
      setDialogOpen(false);
      setHasArchiveError(false);
      focusPageTitle();
      if (!call.reached) {
        showToast({ tone: 'destructive', title: messages.projects.details.archiveDialog.error });
      }
      return;
    }
    if (call.reached) {
      focusPageTitle();
    } else if (status === 'active') {
      focusPageTitle();
    }
  }, [isRefreshing, status, messages]);

  /** The lock is set synchronously and held until the re-read ends: a disabled button alone cannot stop two calls. */
  async function run(action: ProjectTransition) {
    if (isLocked.current || pending.current) return;
    isLocked.current = true;
    const startedIn = visit.current;
    try {
      clearToast();
      setHasArchiveError(false);
      const outcome = await mutation.mutateAsync(action);
      if (startedIn !== visit.current || outcome.kind === 'session_ended') return;
      const reached = outcome.kind === 'done';
      if (!reached) {
        if (action === 'archive') setHasArchiveError(true);
        else showToast({ tone: 'destructive', title: messages.errors.unexpected });
        // Offline, a re-read is a full page load: the failure stays on the page as it is.
        if (!navigator.onLine) return;
      }
      pending.current = { action, reached };
      startRefresh(() => router.refresh());
    } finally {
      isLocked.current = false;
    }
  }

  function onCloseFocus(event: Event) {
    event.preventDefault();
    if (closedBySuccess.current) {
      closedBySuccess.current = false;
      focusPageTitle();
    } else {
      archiveButton.current?.focus();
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
