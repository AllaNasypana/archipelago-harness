const FIELDS = 'input:not([type="hidden"]), textarea, button[role="combobox"]';

/** Focuses the first enabled field of `root` (an input, a textarea or a Select trigger). */
export function focusFirstField(root: HTMLElement | null): void {
  const fields = root?.querySelectorAll<HTMLElement>(FIELDS) ?? [];
  Array.from(fields)
    .find((field) => !field.matches(':disabled'))
    ?.focus();
}
