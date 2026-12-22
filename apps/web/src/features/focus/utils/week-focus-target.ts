import type { WeekFocusMark } from '../types';

/** The selector of the control a mark stands for, inside the taker's root. */
export const weekFocusTarget = (mark: WeekFocusMark): string =>
  mark === 'tab' ? '[aria-current="page"]' : `[data-week-focus="${mark}"]`;
