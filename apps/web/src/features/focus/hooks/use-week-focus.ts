import { useEffect, useRef, type RefObject } from 'react';
import { focusPageTitle } from '@/lib/utils/focus-page-title';
import type { WeekFocusMark } from '../types';
import { takeWeekFocus } from '../utils/pending-week-focus';
import { weekFocusTarget } from '../utils/week-focus-target';

/**
 * Returns the root to put on the taker's element. On mount and when `key` (the rendered week or
 * tab) changes, the focus goes to the control the user marked, else to the page title when that
 * control is gone or `aria-disabled`; without a mark nothing moves (HSA-R1). `kinds` is constant.
 */
export function useWeekFocus<T extends HTMLElement>(
  kinds: readonly WeekFocusMark[],
  key: string,
): RefObject<T | null> {
  const root = useRef<T>(null);

  useEffect(() => {
    const mark = takeWeekFocus(kinds);
    if (!mark) return;
    const target = root.current?.querySelector<HTMLElement>(weekFocusTarget(mark));
    if (target && target.getAttribute('aria-disabled') !== 'true') target.focus();
    else focusPageTitle();
  }, [key, kinds]);

  return root;
}
