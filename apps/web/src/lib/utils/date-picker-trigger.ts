/** The button a `DatePicker` shows while closed. */
export function isDatePickerTrigger(target: EventTarget): target is HTMLButtonElement {
  return target instanceof HTMLButtonElement && target.matches('button[data-date-picker-trigger]');
}
