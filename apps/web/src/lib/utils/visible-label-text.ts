/** A label's text without its `aria-hidden` parts (the required marker), as a screen reader reads it. */
export function visibleLabelText(label: HTMLLabelElement): string {
  const copy = label.cloneNode(true) as HTMLLabelElement;
  copy.querySelectorAll('[aria-hidden="true"]').forEach((node) => node.remove());
  return copy.textContent?.trim() ?? '';
}
