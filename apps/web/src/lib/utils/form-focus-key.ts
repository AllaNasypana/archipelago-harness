import { isDatePickerTrigger } from '@/lib/utils/date-picker-trigger';

/** A control of an Edit form, named so it can be found again after the form remounts. */
export type FormFocusKey =
  { kind: 'field'; name: string } | { kind: 'date-picker' } | { kind: 'cancel' } | { kind: 'save' };

const CANCEL = '.form-actions a';
const SAVE = 'button[type=submit]';

export function formFocusKey(element: Element): FormFocusKey | null {
  if (isDatePickerTrigger(element)) return { kind: 'date-picker' };
  if (element.matches(SAVE)) return { kind: 'save' };
  if (element.matches(CANCEL)) return { kind: 'cancel' };
  const isField =
    element instanceof HTMLInputElement ||
    element instanceof HTMLTextAreaElement ||
    element instanceof HTMLSelectElement;
  return isField && element.name ? { kind: 'field', name: element.name } : null;
}

/** A radio group is found at its checked radio (its Tab stop), else its first. */
export function findFormFocusTarget(root: HTMLElement, key: FormFocusKey): HTMLElement | null {
  switch (key.kind) {
    case 'date-picker':
      return root.querySelector<HTMLElement>('button[data-date-picker-trigger]');
    case 'cancel':
      return root.querySelector<HTMLElement>(CANCEL);
    case 'save':
      return root.querySelector<HTMLElement>(SAVE);
    case 'field': {
      const name = CSS.escape(key.name);
      return (
        root.querySelector<HTMLElement>(`input[name="${name}"]:checked`) ??
        root.querySelector<HTMLElement>(`[name="${name}"]`)
      );
    }
  }
}
