/** The floating panel `DropdownMenu` and `Select` open; each adds only its own sizing. */
export const popoverSurface =
  'z-50 rounded-lg border border-border bg-card p-1 text-card-foreground shadow-md';

/** One row of such a panel; the highlight comes from Radix's `data-highlighted`. */
export const popoverItem =
  'focus-ring flex min-h-9 cursor-pointer items-center gap-2 rounded-md px-2 text-sm text-foreground transition-colors data-[highlighted]:bg-muted active:bg-pressed';
