'use client';

import { useEffect, useRef } from 'react';

/**
 * Returns a check that is true when the element last focused was removed from the page and the
 * focus fell to the body: content that held the focus was swapped out (US-06-09-web AC-2, AC-7).
 */
export function useLostFocus(): () => boolean {
  const last = useRef<Element | null>(null);

  useEffect(() => {
    const remember = (event: FocusEvent) => {
      last.current = event.target instanceof Element ? event.target : null;
    };
    document.addEventListener('focusin', remember);
    return () => {
      document.removeEventListener('focusin', remember);
      last.current = null;
    };
  }, []);

  return () =>
    last.current !== null && !last.current.isConnected && document.activeElement === document.body;
}
