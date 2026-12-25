'use client';

import { useLayoutEffect, useRef, type RefObject } from 'react';
import { useRetryLoad } from '@/hooks/use-retry-load';
import { focusPageTitle } from '@/lib/utils/focus-page-title';

/** Try again of the Load error; a focus left on it goes to the page title when the cards come. */
export function useDashboardRetry(): {
  buttonRef: RefObject<HTMLButtonElement | null>;
  isPending: boolean;
  retry: () => void;
} {
  const { retry: reload, isPending } = useRetryLoad();
  const buttonRef = useRef<HTMLButtonElement>(null);

  // A layout cleanup runs while the button is still in the document and can hold the focus.
  useLayoutEffect(() => {
    const button = buttonRef.current;
    return () => {
      if (button && document.activeElement === button) focusPageTitle();
    };
  }, []);

  const retry = () => {
    if (!isPending) reload();
  };

  return { buttonRef, isPending, retry };
}
