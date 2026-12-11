# 3. Dialogs with their own URL — intercepting + parallel routes

Use when a dialog should be linkable and close on browser Back (e.g. a Goal opened from a list).
Dialogs that are only a confirmation (archive, delete) stay local state. The epic's route table
decides which it is: a dialog the epic says has no route of its own or does not change the URL
(Add / Edit Contribution, EPIC-04 §5; Update Progress, EPIC-05 §3.2) is local state, not an
intercepted route.

A local confirmation uses `ConfirmDialog` (`components/ui/confirm-dialog.tsx`): focus starts on
Cancel, and while `isBusy` the dialog cannot be dismissed. (US-02-05-web)

A form dialog (Add / Edit Contribution, Update Progress) is `FormDialog` (`components/ui/form-dialog.tsx`): one owner per page, above every trigger and the content, so a `router.refresh()` swaps triggers, never the open form. The form mounts per opening, `isBusy` blocks every close, and the focus returns to the opener, else to the page title. An owner that opens it with data (Edit on a row) passes its own `useFormDialogState()` and renders the dialog after its `children`, never around them. (US-04-04-web, US-04-07-web, US-04-13-web)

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
  exact. (US-00-04-web) Radix packages whose layers nest (a `Select` inside a `Popover`) resolve one `@radix-ui/react-dismissable-layer` version and are upgraded together; otherwise one Esc closes both. (US-00-25-web)
- Every dialog is a Radix modal (`ConfirmDialog`, `UnsavedChangesDialog`, `Sheet`): content outside
  it is `aria-hidden`, the focus is trapped and loops, pointer events are blocked. That is the
  "inert" page of design README → Dialogs; no HTML `inert` attribute is added (D-03-08).
  (US-00-15-web)

Docs: `03-api-reference/03-file-conventions/intercepting-routes.md`, `parallel-routes.md`,
`default.md`.
