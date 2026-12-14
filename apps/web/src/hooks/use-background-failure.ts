'use client';

import { hashKey } from '@tanstack/react-query';
import { useSyncExternalStore } from 'react';
import {
  getRereadSnapshot,
  getServerRereadSnapshot,
  subscribeRereadStore,
} from '@/lib/utils/page-reread-store';

/**
 * Whether the query's last failure came from the re-read on return to the tab, not from the
 * tab's own work. The caller adds the failure test (D-05-22).
 */
export function useBackgroundFailure(
  queryKey: readonly unknown[],
  result: { dataUpdatedAt: number; errorUpdateCount: number },
): boolean {
  const { marks } = useSyncExternalStore(
    subscribeRereadStore,
    getRereadSnapshot,
    getServerRereadSnapshot,
  );
  const mark = marks.get(hashKey(queryKey));
  if (!mark) return false;
  const isSame =
    mark.dataUpdatedAt === result.dataUpdatedAt &&
    mark.errorUpdateCount === result.errorUpdateCount;
  if (mark.phase === 'settled') return isSame;
  return mark.isKept === true || !isSame;
}
