import type { GoalFilterControl, GoalFilterFocusTarget } from '../types';

/** The filter control that changed the URL and should keep focus once the new URL renders; browser only. */
let pending: GoalFilterFocusTarget | null = null;

export function markGoalFilterFocus(target: GoalFilterFocusTarget): void {
  pending = target;
}

/** The marked control when `href` is the marked one; always clears, so a stale mark never lingers. */
export function takeGoalFilterFocus(href: string): GoalFilterControl | null {
  const taken = pending;
  pending = null;
  return taken?.href === href ? taken.control : null;
}
