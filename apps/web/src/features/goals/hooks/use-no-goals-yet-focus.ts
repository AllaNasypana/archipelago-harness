import { useMountEffect } from '@/hooks/use-mount-effect';
import { focusPageTitle } from '@/lib/utils/focus-page-title';
import { takeGoalFilterFocus } from '../utils/pending-goal-filter-focus';

/** After Clear filters lands on "No goals yet" (no filter bar), the focus moves to the page title. */
export function useNoGoalsYetFocus(clearHref: string): void {
  useMountEffect(() => {
    if (takeGoalFilterFocus(clearHref)) focusPageTitle();
  });
}
