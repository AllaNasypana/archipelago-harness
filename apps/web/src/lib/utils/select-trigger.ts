/** The button a `Select` shows while closed (the combobox role Radix gives it). */
export function isSelectTrigger(target: EventTarget): target is HTMLButtonElement {
  return target instanceof HTMLButtonElement && target.matches('button[role="combobox"]');
}
