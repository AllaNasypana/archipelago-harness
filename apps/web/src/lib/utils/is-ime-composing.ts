import type { KeyboardEvent } from 'react';

/** Safari ends a composition with an Enter whose `isComposing` is false but whose keyCode is 229. */
const IME_PROCESS_KEY = 229;

/** Whether a key belongs to an input method composition, so it must act on nothing else. */
export function isImeComposing(event: KeyboardEvent): boolean {
  return event.nativeEvent.isComposing || event.keyCode === IME_PROCESS_KEY;
}
