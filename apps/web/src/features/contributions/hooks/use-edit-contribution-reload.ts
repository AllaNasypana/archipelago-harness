'use client';

import { useQueryClient, type InfiniteData } from '@tanstack/react-query';
import { useState } from 'react';
import { useLeaveGuard } from '@/hooks/use-leave-guard';
import { useStaleEdit } from '@/hooks/use-stale-edit';
import { contributionListQueryKey } from '../utils/contribution-list-query';
import { toReloadedRow } from '../utils/to-reloaded-row';
import type {
  ContributionListPage,
  EditContributionReload,
  EditContributionReloadOptions,
  ReloadedRow,
} from '../types';
import { useUrlContributionFilters } from './use-url-contribution-filters';

/**
 * What must outlive a reset of the form: the row the dialog now stands on, the lock, and the
 * re-read of the list the page shows after a `stale_write` (ADR-012, ADR-016 §6).
 */
export function useEditContributionReload({
  row,
  reset,
  onDeleted,
  onUnchanged,
}: EditContributionReloadOptions): EditContributionReload {
  const queryClient = useQueryClient();
  const filters = useUrlContributionFilters();
  const { dropSentinel } = useLeaveGuard();
  const [current, setCurrent] = useState(row);
  const [isLocked, setIsLocked] = useState(false);
  const stale = useStaleEdit(current.version, { reread, onUnchanged });

  function classify(): ReloadedRow {
    const data = queryClient.getQueryData<InfiniteData<ContributionListPage>>(
      contributionListQueryKey(filters),
    );
    return toReloadedRow(current.id, current.version, data);
  }

  /** `true` when the list brought a new state; `false` when it found nothing new. */
  async function reread(): Promise<boolean> {
    const reloaded = classify();
    if (reloaded.kind === 'unchanged') return false;
    if (reloaded.kind === 'gone') {
      onDeleted();
      return true;
    }
    setCurrent(reloaded.row);
    reset(reloaded.row);
    if (reloaded.kind === 'locked') setIsLocked(true);
    return true;
  }

  async function handleStale() {
    await dropSentinel();
    stale.onStale();
  }

  /** A finalized week locks the dialog only when the row says so; else the Date is the refused field (C1). */
  function handleWeekFinalized(): 'locked' | 'under_date' {
    if (classify().kind !== 'locked') return 'under_date';
    setIsLocked(true);
    return 'locked';
  }

  return {
    current,
    isLocked,
    isStale: stale.isStale,
    isRereading: stale.isRefreshing,
    onSubmitStart: stale.onSubmitStart,
    lock: () => setIsLocked(true),
    handleStale,
    handleWeekFinalized,
  };
}
