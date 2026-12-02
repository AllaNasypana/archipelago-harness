import type { LocaleFocusTarget } from '../types';

/** Which control to focus once the page of the new locale has mounted; browser only. */
let pending: LocaleFocusTarget | null = null;

export function markLocaleFocus(target: LocaleFocusTarget): void {
  pending = target;
}

/** True once for the marked kind and locale, then clears; any other target keeps the mark. */
export function takeLocaleFocus(target: LocaleFocusTarget): boolean {
  if (pending?.kind !== target.kind || pending.locale !== target.locale) return false;
  pending = null;
  return true;
}

export function clearLocaleFocus(): void {
  pending = null;
}
