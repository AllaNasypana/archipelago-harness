/** The Load More button itself: a button of the list root outside the table (not a row control). */
export function isLoadMoreControl(
  control: Element | null,
  root: HTMLElement | null,
): control is HTMLButtonElement {
  return (
    control instanceof HTMLButtonElement && !!root?.contains(control) && !control.closest('table')
  );
}
