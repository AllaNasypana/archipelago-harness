export type FilterFocusTarget = { control: string; href: string };

/** The filter control that changed the URL and should keep focus once the new URL renders; browser only. */
let pending: FilterFocusTarget | null = null;

export function markFilterFocus(target: FilterFocusTarget): void {
  pending = target;
}

/** The marked control when `href` is the marked one; always clears, so a stale mark never lingers. */
export function takeFilterFocus(href: string): string | null {
  const taken = pending;
  pending = null;
  return taken?.href === href ? taken.control : null;
}
