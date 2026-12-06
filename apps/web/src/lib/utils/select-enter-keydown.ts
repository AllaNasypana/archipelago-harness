import type { KeyboardEvent } from 'react';

const IME_PROCESS_KEY = 229;

/**
 * The Enter rule of a closed native select: a plain, Shift or Alt Enter opens its list instead of
 * submitting the form. Ctrl/Cmd+Enter is left to the form handler; a repeated Enter or a browser
 * without `showPicker()` is still prevented, so nothing submits.
 */
export function openSelectOnEnter(event: KeyboardEvent<HTMLSelectElement>): void {
  if (event.key !== 'Enter' || event.nativeEvent.isComposing || event.keyCode === IME_PROCESS_KEY) {
    return;
  }
  if (event.ctrlKey || event.metaKey) return;
  event.preventDefault();
  if (event.repeat) return;
  const select = event.currentTarget;
  if (typeof select.showPicker !== 'function') return;
  try {
    select.showPicker();
  } catch {
    // NotAllowedError: the browser refused to open the list; the Enter stays prevented.
  }
}
