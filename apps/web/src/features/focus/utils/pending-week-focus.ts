import type { WeekFocusMark } from '../types';

/** The control that changed the week, to keep focus once the new week renders; browser only. */
let pending: WeekFocusMark | null = null;

export function markWeekFocus(mark: WeekFocusMark): void {
  pending = mark;
}

/** The mark when it is one of `kinds`, cleared; another kind stays for its own taker. */
export function takeWeekFocus(kinds: readonly WeekFocusMark[]): WeekFocusMark | null {
  if (pending === null || !kinds.includes(pending)) return null;
  const taken = pending;
  pending = null;
  return taken;
}
