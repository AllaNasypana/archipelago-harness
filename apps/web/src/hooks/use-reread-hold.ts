'use client';

import { useEffect, useId } from 'react';
import { setRereadHold } from '@/lib/utils/page-reread-store';

/** Holds the server refresh of a page re-read while `isActive` and the caller is mounted. */
export function useRereadHold(isActive: boolean): void {
  const owner = useId();
  useEffect(() => {
    setRereadHold(owner, isActive);
    return () => setRereadHold(owner, false);
  }, [owner, isActive]);
}
