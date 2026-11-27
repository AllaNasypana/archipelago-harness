# 3. Dialogs with their own URL — intercepting + parallel routes

Use when a dialog should be linkable and close on browser Back (e.g. a Goal opened from a list).
Dialogs that are only a confirmation (archive, delete) stay local state. The epic's route table
decides which it is: a dialog the epic says has no route of its own or does not change the URL
(Add / Edit Contribution, EPIC-04 §5; Update Progress, EPIC-05 §3.2) is local state, not an
intercepted route.

A local confirmation uses `ConfirmDialog` (`components/ui/confirm-dialog.tsx`, Radix Dialog,
centered `max-w-md`, backdrop `DialogOverlay`): focus starts on the first action (Cancel); while
`isBusy`, Esc and outside click are ignored and Cancel is `aria-disabled`; the confirm is
`Button isLoading keepFocus`. (US-02-05-web)

```text
app/[locale]/(protected)/goals/
├── layout.tsx              # renders {children} and {modal}
├── page.tsx                # goals list
├── [goalId]/page.tsx       # full page: direct link, refresh
└── @modal/
    ├── default.tsx         # returns null — required, otherwise refresh renders 404
    └── (.)[goalId]/page.tsx  # same content inside a Dialog on client navigation
```

- Both pages render the same feature component; only the wrapper differs.
- Close with `router.back()`; the Dialog primitive from `components/ui` provides focus trap,
  `Esc` and focus return (WCAG 2.2 AA).
- The dialog primitive is `components/ui/sheet.tsx` (Radix Dialog: focus trap, Escape, outside
  click, focus return; `aria-modal="true"` is set explicitly), and tooltips use
  `components/ui/tooltip.tsx` (Radix Tooltip: hover and keyboard focus, Escape). Radix
  primitives are hand-written shadcn-style files, and each `@radix-ui/*` package is pinned
  exact. (US-00-04-web)

Docs: `03-api-reference/03-file-conventions/intercepting-routes.md`, `parallel-routes.md`,
`default.md`.
