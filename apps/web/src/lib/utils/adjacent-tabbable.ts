const TABBABLE = 'a[href], button, input, select, textarea, [tabindex]';

function isTabbable(element: HTMLElement): boolean {
  if (element.tabIndex < 0 || element.matches(':disabled')) return false;
  for (let node: HTMLElement | null = element; node; node = node.parentElement) {
    if (node.hidden || getComputedStyle(node).display === 'none') return false;
  }
  return true;
}

/** The next or previous tabbable element in document order, or `null` at the end of the page. */
export function adjacentTabbable(
  from: HTMLElement,
  direction: 'next' | 'previous',
): HTMLElement | null {
  const tabbable = Array.from(document.querySelectorAll<HTMLElement>(TABBABLE)).filter(
    (element) => element === from || isTabbable(element),
  );
  const index = tabbable.indexOf(from);
  return tabbable[direction === 'next' ? index + 1 : index - 1] ?? null;
}
