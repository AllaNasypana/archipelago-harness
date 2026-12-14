'use client';

import { useTransition, type TransitionStartFunction } from 'react';
import { useRereadHold } from '@/hooks/use-reread-hold';

/** `useTransition` for a page's own `router.refresh()`; its pending time holds a page re-read. */
export function useRefreshTransition(): [boolean, TransitionStartFunction] {
  const [isPending, start] = useTransition();
  useRereadHold(isPending);
  return [isPending, start];
}
