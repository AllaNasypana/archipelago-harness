'use client';

import { useState, useSyncExternalStore, type ReactNode } from 'react';
import { hasDashboardValuesOnScreen, subscribeDashboardReads } from '../utils/dashboard-read-store';

/**
 * The last good content in place of a failed read's while values are on screen, else `content`. A
 * failed answer that names another week forgets it.
 */
export function useKeptContent(
  content: ReactNode,
  isFailed: boolean,
  weekStart?: string,
): ReactNode {
  const good = isFailed ? null : { content, weekStart };
  const [kept, setKept] = useState(good);
  const isOnScreen = useSyncExternalStore(
    subscribeDashboardReads,
    hasDashboardValuesOnScreen,
    () => false,
  );
  if (good && kept?.content !== content) setKept(good);
  if (isFailed && kept && weekStart !== undefined && kept.weekStart !== weekStart) setKept(null);

  return isFailed && isOnScreen && kept ? kept.content : content;
}
