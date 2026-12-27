'use client';

import { useLayoutEffect, useRef, type RefObject } from 'react';
import { focusPageTitle } from '@/lib/utils/focus-page-title';

/**
 * Try again of a load error block: ignored while pending; a focus left on the button when the block
 * is replaced goes to the page title.
 */
export function useRetryButton({
  onRetry,
  isPending,
}: {
  onRetry: () => void;
  isPending: boolean;
}): { buttonRef: RefObject<HTMLButtonElement | null>; retry: () => void } {
  const buttonRef = useRef<HTMLButtonElement>(null);

  // A layout cleanup runs while the button is still in the document and can hold the focus.
  useLayoutEffect(() => {
    const button = buttonRef.current;
    return () => {
      if (button && document.activeElement === button) focusPageTitle();
    };
  }, []);

  const retry = () => {
    if (!isPending) onRetry();
  };

  return { buttonRef, retry };
}
