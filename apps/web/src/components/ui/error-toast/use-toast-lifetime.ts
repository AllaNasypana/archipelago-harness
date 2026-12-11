'use client';

import { useEffect, useRef } from 'react';
import { useIsToastPaused } from '@/components/ui/toast-pause-context';

export const TOAST_LIFETIME_MS = 10_000;

/** Calls `onExpire` once the toast has been shown for 10 s, not counting the time it was paused (AC-1, AC-2). */
export function useToastLifetime(onExpire: () => void): void {
  const isPaused = useIsToastPaused();
  const timeLeft = useRef(TOAST_LIFETIME_MS);

  useEffect(() => {
    if (isPaused) return;
    const startedAt = Date.now();
    const timer = setTimeout(onExpire, timeLeft.current);
    return () => {
      clearTimeout(timer);
      timeLeft.current = Math.max(0, timeLeft.current - (Date.now() - startedAt));
    };
  }, [isPaused, onExpire]);
}
