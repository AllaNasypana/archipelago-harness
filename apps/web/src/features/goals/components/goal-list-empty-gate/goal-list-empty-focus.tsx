'use client';

import { usePageTitleFocus } from '@/hooks/use-page-title-focus';

/** Carries the focus hook into the server component `GoalListEmpty`; renders nothing. */
export function GoalListEmptyFocus({ clearHref }: { clearHref: string }): null {
  usePageTitleFocus(clearHref);
  return null;
}
