'use client';

import { useMutation, useQueryClient, type InfiniteData } from '@tanstack/react-query';
import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent } from 'react';
import { useSessionEndedRedirect } from '@/hooks/use-session-ended-redirect';
import { reportDashboardSave } from '@/lib/utils/dashboard-save-store';
import { focusPageTitle } from '@/lib/utils/focus-page-title';
import { CONTRIBUTIONS_QUERY_KEY } from '../constants';
import { deleteRemoveContribution } from '../requests/delete-remove-contribution';
import { contributionListQueryKey } from '../utils/contribution-list-query';
import { latestContributionsQueryKey } from '../utils/latest-contributions-query';
import { lockReasonOf } from '../utils/lock-reason-of';
import { toReloadedLatestRow } from '../utils/to-reloaded-latest-row';
import { toReloadedRow } from '../utils/to-reloaded-row';
import type {
  ContributionListPage,
  DeleteContributionOutcome,
  DeleteNotice,
  DeleteRowSource,
  EditableContribution,
  LatestContributionsOutcome,
  LockReason,
} from '../types';
import { useUrlContributionFilters } from './use-url-contribution-filters';

/**
 * The Delete owner's dialog, the row it stands on and the call. The list is re-read after every
 * call but a session end; the outcome is judged once that re-read is done (ADR-016 §6, D-04-31).
 * `latest` names the newest entries of a Goal Details section, the row source of a stale answer
 * where there is no list.
 */
export function useDeleteContributionState(latest?: DeleteRowSource) {
  const queryClient = useQueryClient();
  const filters = useUrlContributionFilters();
  const redirectIfEnded = useSessionEndedRedirect();
  const [row, setRow] = useState<EditableContribution | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [notice, setNotice] = useState<DeleteNotice>(null);
  const [lockReason, setLockReason] = useState<LockReason>('other');
  const cancelRef = useRef<HTMLButtonElement | null>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  const isLocked = useRef(false);
  /** Counts the times Activity hid the page: an outcome of an earlier visit is dropped. */
  const visit = useRef(0);

  const mutation = useMutation({
    mutationFn: (id: string) => deleteRemoveContribution(id, redirectIfEnded),
    onSettled: (outcome: DeleteContributionOutcome | undefined) => {
      if (outcome?.kind === 'deleted') reportDashboardSave();
      if (outcome?.kind === 'session_ended') return;
      return queryClient.invalidateQueries({ queryKey: CONTRIBUTIONS_QUERY_KEY });
    },
  });
  const { reset: resetMutation } = mutation;
  const isBusy = mutation.isPending;

  /** Activity keeps the page after the navigation away from it: it comes back closed and idle. */
  useLayoutEffect(() => {
    return () => {
      visit.current += 1;
      setIsOpen(false);
      setNotice(null);
      resetMutation();
    };
  }, [resetMutation]);

  /** The confirm is gone with a lock: Cancel, enabled again once the call ends, takes the focus. */
  useEffect(() => {
    if (notice === 'locked' && !isBusy) cancelRef.current?.focus();
  }, [notice, isBusy]);

  function open(next: EditableContribution, event: MouseEvent<HTMLElement>) {
    openerRef.current = event.currentTarget;
    setRow(next);
    setNotice(null);
    setLockReason('other');
    setIsOpen(true);
  }

  function onOpenChange(next: boolean) {
    if (!next && !isBusy) setIsOpen(false);
  }

  /** The entry is gone: its row's button may be too, so the title takes the focus. */
  function closeDeleted() {
    openerRef.current = null;
    setIsOpen(false);
    focusPageTitle();
  }

  function handleStale(current: EditableContribution) {
    const reloaded = latest
      ? toReloadedLatestRow(
          current.id,
          current.version,
          queryClient.getQueryData<LatestContributionsOutcome>(latestContributionsQueryKey(latest)),
        )
      : toReloadedRow(
          current.id,
          current.version,
          queryClient.getQueryData<InfiniteData<ContributionListPage>>(
            contributionListQueryKey(filters),
          ),
        );
    if (reloaded.kind === 'gone') return closeDeleted();
    if (reloaded.kind === 'unchanged' || reloaded.kind === 'left') return setNotice('failed');
    setRow(reloaded.row);
    if (reloaded.kind === 'locked') setLockReason(lockReasonOf(reloaded.row));
    setNotice(reloaded.kind === 'locked' ? 'locked' : 'stale');
  }

  /** The lock is set synchronously: a disabled button alone cannot stop two calls. */
  async function confirm() {
    if (!row || isLocked.current) return;
    isLocked.current = true;
    const startedIn = visit.current;
    try {
      setNotice(null);
      const { kind } = await mutation.mutateAsync(row.id);
      if (startedIn !== visit.current) return;
      if (kind === 'deleted') closeDeleted();
      else if (kind === 'goal_completed' || kind === 'not_deletable') {
        setLockReason(kind === 'goal_completed' ? 'goal_completed' : 'other');
        setNotice('locked');
      } else if (kind === 'stale') handleStale(row);
      else if (kind === 'unexpected') setNotice('failed');
    } finally {
      isLocked.current = false;
    }
  }

  function onCloseFocus(event: Event) {
    event.preventDefault();
    if (openerRef.current?.isConnected) openerRef.current.focus();
    else focusPageTitle();
  }

  return {
    value: { open },
    row,
    isOpen,
    notice,
    lockReason,
    isBusy,
    cancelRef,
    onOpenChange,
    confirm,
    onCloseFocus,
  };
}
