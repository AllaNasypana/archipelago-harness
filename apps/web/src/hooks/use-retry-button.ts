'use client';

import { useLayoutEffect, useRef, type RefObject } from 'react';
import { focusPageTitle } from '@/lib/utils/focus-page-title';

/**
 * Try again of a load error block, or Retry of a save: ignored while pending; a focus left on the
 * button when it is removed goes to `focusTarget`, else to the page title.
 */
export function useRetryButton({
  onRetry,
  isPending,
  focusTarget,
}: {
  onRetry: () => void;
  isPending: boolean;
  focusTarget?: RefObject<HTMLElement | null>;
}): { buttonRef: RefObject<HTMLButtonElement | null>; retry: () => void } {
  const buttonRef = useRef<HTMLButtonElement>(null);

  // A layout cleanup runs while the button is still in the document and can hold the focus.
  useLayoutEffect(() => {
    const button = buttonRef.current;
    const target = focusTarget?.current;
    return () => {
      if (!button || document.activeElement !== button) return;
      if (target) target.focus();
      else focusPageTitle();
    };
  }, [focusTarget]);

  const retry = () => {
    if (!isPending) onRetry();
  };

  return { buttonRef, retry };
}
