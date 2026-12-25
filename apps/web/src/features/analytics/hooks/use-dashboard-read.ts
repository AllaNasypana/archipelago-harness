'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useSyncExternalStore } from 'react';
import { useRefreshTransition } from '@/hooks/use-refresh-transition';
import {
  getDashboardSaves,
  getServerDashboardSaves,
  subscribeDashboardSaves,
} from '@/lib/utils/dashboard-save-store';
import type { DashboardRead } from '../types';
import { claimDashboardReread, showDashboardRead } from '../utils/dashboard-read-store';

/** Reports a shown read, and reads the page again when a save has outdated it. */
export function useDashboardRead(read: DashboardRead): void {
  const router = useRouter();
  const [, startRefresh] = useRefreshTransition();
  const saves = useSyncExternalStore(
    subscribeDashboardSaves,
    getDashboardSaves,
    getServerDashboardSaves,
  );

  useEffect(() => showDashboardRead(read), [read]);
  useEffect(() => {
    // Offline, a refresh is a full page load; the re-read on `online` brings the values.
    if (navigator.onLine && claimDashboardReread(read.id)) startRefresh(() => router.refresh());
  }, [read, saves, router, startRefresh]);
}
