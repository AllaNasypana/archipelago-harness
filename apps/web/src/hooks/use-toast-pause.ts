'use client';

import {
  useEffect,
  useState,
  useSyncExternalStore,
  type FocusEventHandler,
  type MouseEventHandler,
  type RefCallback,
} from 'react';
import {
  getDocumentHidden,
  getServerDocumentHidden,
  subscribeDocumentHidden,
} from '@/lib/utils/document-hidden';

/**
 * Whether the countdown of the toasts in a region stands still: the pointer is over it, the focus
 * is inside it, or the tab is hidden. A focused control that is removed fires no `blur`, so the
 * observer on the region reads the focus again after every change (AC-2).
 */
export function useToastPause(): {
  isPaused: boolean;
  ref: RefCallback<HTMLElement>;
  handlers: {
    onMouseEnter: MouseEventHandler;
    onMouseLeave: MouseEventHandler;
    onFocus: FocusEventHandler;
    onBlur: FocusEventHandler;
  };
} {
  const [hasPointer, setHasPointer] = useState(false);
  const [hasFocus, setHasFocus] = useState(false);
  const isHidden = useSyncExternalStore(
    subscribeDocumentHidden,
    getDocumentHidden,
    getServerDocumentHidden,
  );

  const [region, setRegion] = useState<HTMLElement | null>(null);

  // `setRegion` is a stable ref, so the observer lives as long as the region does.
  useEffect(() => {
    if (!region) return;
    const observer = new MutationObserver(() =>
      setHasFocus(region.contains(document.activeElement)),
    );
    observer.observe(region, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, [region]);

  return {
    isPaused: hasPointer || hasFocus || isHidden,
    ref: setRegion,
    handlers: {
      onMouseEnter: () => setHasPointer(true),
      onMouseLeave: () => setHasPointer(false),
      onFocus: () => setHasFocus(true),
      onBlur: (event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setHasFocus(false);
      },
    },
  };
}
