import type { KeyboardEvent } from 'react';

import { isDatePickerTrigger } from './date-picker-trigger';
import { isImeComposing } from './is-ime-composing';
import { nextFormField } from './next-form-field';
import { isSelectTrigger } from './select-trigger';

const SUBMIT = 'button:not([type]), button[type="submit"], input[type="submit"]';
const NON_FIELD_INPUTS = new Set(['button', 'submit', 'reset', 'image', 'hidden']);

function isSubmitButton(target: EventTarget): boolean {
  return target instanceof HTMLElement && target.matches(SUBMIT);
}

function isFormField(target: EventTarget): target is HTMLElement {
  if (target instanceof HTMLInputElement) return !NON_FIELD_INPUTS.has(target.type);
  return (
    target instanceof HTMLTextAreaElement || isSelectTrigger(target) || isDatePickerTrigger(target)
  );
}

/**
 * The `onKeyDown` of a create or edit form that opts in: Enter moves the focus to the next field
 * (the last one to Submit) instead of submitting, Ctrl/Cmd+Enter submits through `requestSubmit()`.
 */
export function handleFormEnterKeyDown(event: KeyboardEvent<HTMLFormElement>): void {
  if (event.key !== 'Enter' || isImeComposing(event)) return;
  const { target } = event;
  if (isSubmitButton(target)) {
    if (event.repeat) event.preventDefault();
    return;
  }
  if (!isFormField(target)) return;
  if (event.ctrlKey || event.metaKey) {
    event.preventDefault();
    (target as HTMLInputElement | HTMLButtonElement).form?.requestSubmit();
    return;
  }
  if (
    target instanceof HTMLTextAreaElement ||
    isSelectTrigger(target) ||
    isDatePickerTrigger(target)
  )
    return;
  event.preventDefault();
  if (event.repeat) return;
  const next = nextFormField(target) ?? event.currentTarget.querySelector<HTMLElement>(SUBMIT);
  if (next && !next.matches(':disabled')) next.focus();
}
