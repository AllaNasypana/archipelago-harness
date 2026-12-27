'use client';

import type { RefObject } from 'react';
import { useRetryButton } from '@/hooks/use-retry-button';
import { useRetryLoad } from '@/hooks/use-retry-load';

/** Try again of the Load error; a focus left on it goes to the page title when the cards come. */
export function useDashboardRetry(): {
  buttonRef: RefObject<HTMLButtonElement | null>;
  isPending: boolean;
  retry: () => void;
} {
  const { retry: reload, isPending } = useRetryLoad();
  const { buttonRef, retry } = useRetryButton({ onRetry: reload, isPending });

  return { buttonRef, isPending, retry };
}
