'use client';

import { useQueryClient, type InfiniteData } from '@tanstack/react-query';
import { useState } from 'react';
import { useLeaveGuard } from '@/hooks/use-leave-guard';
import { useStaleEdit } from '@/hooks/use-stale-edit';
import { contributionListQueryKey } from '../utils/contribution-list-query';
import { latestContributionsQueryKey } from '../utils/latest-contributions-query';
import { lockReasonOf } from '../utils/lock-reason-of';
import { toReloadedLatestRow } from '../utils/to-reloaded-latest-row';
import { toReloadedRow } from '../utils/to-reloaded-row';
import type {
  ContributionListPage,
  EditContributionReload,
  EditContributionReloadOptions,
  LatestContributionsOutcome,
  LockReason,
  ReloadedRow,
} from '../types';
import { useUrlContributionFilters } from './use-url-contribution-filters';

/**
 * What must outlive a reset of the form: the row the dialog now stands on, the lock, and the
 * re-read of the list the page shows after a `stale_write` (ADR-012, ADR-016 §6).
 */
export function useEditContributionReload({
  row,
  section,
  reset,
  onDeleted,
  onUnchanged,
}: EditContributionReloadOptions): EditContributionReload {
  const queryClient = useQueryClient();
  const filters = useUrlContributionFilters();
  const { dropSentinel } = useLeaveGuard();
  const [current, setCurrent] = useState(row);
  const [lockReason, setLockReason] = useState<LockReason | null>(null);
  const stale = useStaleEdit(current.version, { reread, onUnchanged });

  function classify(): ReloadedRow {
    if (section) {
      return toReloadedLatestRow(
        current.id,
        current.version,
        queryClient.getQueryData<LatestContributionsOutcome>(
          latestContributionsQueryKey(section.latest),
        ),
      );
    }
    const data = queryClient.getQueryData<InfiniteData<ContributionListPage>>(
      contributionListQueryKey(filters),
    );
    return toReloadedRow(current.id, current.version, data);
  }

  /** `true` when the re-read settled the conflict (new state, gone or left); else `false`. */
  async function reread(): Promise<boolean> {
    const reloaded = classify();
    if (reloaded.kind === 'unchanged') return false;
    if (reloaded.kind === 'left') {
      section?.onLeft();
      return true;
    }
    if (reloaded.kind === 'gone') {
      onDeleted();
      return true;
    }
    setCurrent(reloaded.row);
    reset(reloaded.row);
    if (reloaded.kind === 'locked') setLockReason(lockReasonOf(reloaded.row));
    return true;
  }

  async function handleStale() {
    await dropSentinel();
    stale.onStale();
  }

  /** A finalized week locks the dialog only when the row says so; else the Date is the refused field (C1). */
  function handleWeekFinalized(): 'locked' | 'under_date' {
    const reloaded = classify();
    if (reloaded.kind !== 'locked') return 'under_date';
    setLockReason(lockReasonOf(reloaded.row));
    return 'locked';
  }

  return {
    current,
    isLocked: lockReason !== null,
    lockReason,
    isStale: stale.isStale,
    isRereading: stale.isRefreshing,
    onSubmitStart: stale.onSubmitStart,
    lock: setLockReason,
    handleStale,
    handleWeekFinalized,
  };
}
