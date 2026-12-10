import { useEffect } from 'react';
import { focusPageTitle } from '@/lib/utils/focus-page-title';
import { takeFilterFocus } from '@/lib/utils/pending-filter-focus';

/**
 * After Clear filters lands on a page with no filter bar, the focus moves to the page title.
 * `key` retakes the mark when the same mounted component sees another URL.
 */
export function usePageTitleFocus(href: string, key?: string): void {
  useEffect(() => {
    if (takeFilterFocus(href)) focusPageTitle();
  }, [href, key]);
}
