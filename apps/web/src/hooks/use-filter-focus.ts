import { useEffect, useRef, type RefObject } from 'react';
import { takeFilterFocus } from '@/lib/utils/pending-filter-focus';

/**
 * Returns the ref of a filter bar root; once `href` is the marked URL, focuses the marked control
 * inside it (the selected pill for `view`, which has one link per value).
 */
export function useFilterFocus(href: string): RefObject<HTMLDivElement | null> {
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const control = takeFilterFocus(href);
    if (!control) return;
    const selector =
      control === 'view' ? '[data-filter="view"][aria-current]' : `[data-filter="${control}"]`;
    rootRef.current?.querySelector<HTMLElement>(selector)?.focus();
  }, [href]);

  return rootRef;
}
