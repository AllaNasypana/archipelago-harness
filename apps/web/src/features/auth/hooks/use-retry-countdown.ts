'use client';

import { useEffect, useState } from 'react';
import { remainingSeconds } from '../utils/remaining-seconds';

/** Counts whole seconds down to a deadline fixed at `start`, so a sleeping tab cannot prolong the wait. */
export function useRetryCountdown() {
  const [deadline, setDeadline] = useState<Date | null>(null);
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    if (!deadline) return;
    const interval = setInterval(() => {
      const current = new Date();
      if (remainingSeconds(deadline, current) === 0) setDeadline(null);
      else setNow(current);
    }, 1000);
    return () => clearInterval(interval);
  }, [deadline]);

  function start(seconds: number) {
    const current = new Date();
    setNow(current);
    setDeadline(new Date(current.getTime() + seconds * 1000));
  }

  return { remaining: deadline && now ? remainingSeconds(deadline, now) : 0, start };
}
