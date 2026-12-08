'use client';

import { useNoGoalsYetFocus } from '../hooks/use-no-goals-yet-focus';

/** Carries the focus hook into the server component `GoalListEmpty`; renders nothing. */
export function GoalListEmptyFocus({ clearHref }: { clearHref: string }): null {
  useNoGoalsYetFocus(clearHref);
  return null;
}
