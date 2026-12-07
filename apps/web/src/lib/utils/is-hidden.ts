/** True when the element or any ancestor has the `hidden` attribute or `display: none`. */
export function isHidden(element: HTMLElement): boolean {
  for (let node: HTMLElement | null = element; node; node = node.parentElement) {
    if (node.hidden || getComputedStyle(node).display === 'none') return true;
  }
  return false;
}
