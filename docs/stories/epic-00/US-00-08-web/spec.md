---
artifact_type: specification
story: US-00-08-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-11-26T18:50:00Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-00/US-00-08-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-08-web/context.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-08-web/clarification.md, version: 1 }
---

# US-00-08-web — Move toasts to the top right and add a success tone

## Summary

The one `<Toaster />` moves from top center to top right, its top edge just below the app header,
16 px from the right, on every page. The toast primitive gains a `success` tone (check icon,
success surface) that stays until Close, like the other tones. Later stories use it for Save and
Restore (PRJ-AC-019, PRJ-AC-031). No new string, no api call, no rename (C1).

## Acceptance criteria

- **AC-1** Given any page (app shell, auth, onboarding), when a toast is shown, then it is
  top right (`data-y-position=top`, `data-x-position=right` on the Sonner list), with the
  top and right offsets of Design → Position, and the same offsets at the mobile breakpoint, so
  it never covers the header controls. _(README Foundations "Messages", D-02-14; story AC-1)_
  Automated: position and offsets. Visual part: M1.
- **AC-2** Given `showErrorToast({ tone: 'success', title })`, then the toast shows the title, a
  decorative (`aria-hidden`) check icon, the success surface and border, and a Close button; it
  has no auto-close and is dismissed only by Close or `dismissErrorToast`. _(NFR-005; D-02-14,
  D-01-20; PRJ-BR-022, PRJ-BR-023)_
- **AC-3** Given the `destructive`, `warning` and `info` tones, then their classes, icons, polite
  region named `toast.region`, Close button, focus behavior and per-attempt toast lifecycle are
  unchanged; existing specs of them pass without edit except the position test. _(D-01-20,
  web-patterns §7)_
- **AC-4** Given a 360 px viewport (and about 620 and 1440 px), when a toast is shown on an
  app-shell page and on Login, then the whole toast is inside the viewport and the page has no
  horizontal scroll. _(NFR-006)_ Manual check M1; jsdom cannot measure layout (C2).

## Out of scope

- Renaming `ErrorToast`, `showErrorToast`, `ErrorToastContent`, `dismissErrorToast`,
  `useErrorToast` (C1; its own refactor).
- Correcting `docs/design/README.md` and the mockups' `ui.toast` to "just below the header", and
  the stale `mockup.js` comment: design docs, outside the web layer.
- The "Changes saved" / "Project restored" toasts and strings: US-02-04-web, US-02-05-web (R4).
- A new token, contrast pair or string key: `success`/`success-soft` exist, and
  `foreground`/`success-soft` (4.5) and `success`/`card` (3) are already asserted in
  `theme.spec.ts`; the icon is decorative (exemption of `theme.spec.ts`, US-01-06-web).
- Auto-close of any tone (D-02-14); `role="status"` on the toast (R3, would announce twice).
- BR-032: no new UI string, so no `en`/`uk` key is added.

## Design — web

| Section       | Content                                                                                                                                                                                                                                                                                                                                                                                                        |
| ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Route         | None. `<Toaster />` stays mounted once in `app/[locale]/layout.tsx`, after the page content, above every route group (R1). No Next.js API or file convention is used.                                                                                                                                                                                                                                          |
| Components    | `components/ui/toaster.tsx`: `position="top-right"` plus `offset` and `mobileOffset`; `theme="light"` and `customAriaLabel={messages.toast.region}` unchanged. `components/ui/error-toast.tsx`: `ErrorToastContent['tone']` gains `'success'`; `TONES.success` added; `CircleCheck` imported from `lucide-react`. `showErrorToast`, `dismissErrorToast`, `ToastId` and `useErrorToast` unchanged. No new file. |
| Position      | `offset` and `mobileOffset` are both `{ top: '4rem', right: '1rem' }`: Sonner applies `mobileOffset` at `max-width: 600px` and falls back to its 16 px default otherwise, so both are needed. 4rem (64 px) is the app header (about 57 px) plus a gap of about 7 px; it also clears the `LocaleToggle` row of `auth-layout` (`py-6`). The header is not measured at runtime.                                   |
| Form          | None.                                                                                                                                                                                                                                                                                                                                                                                                          |
| UI states     | `success`: `Icon: CircleCheck` (`aria-hidden`, `size-4`, no `mt-0.5`, C3), `box: 'border-success bg-success-soft text-foreground'`, `icon: 'text-success'`; title `font-medium` and optional description as the other tones. Loading, empty, disabled: not applicable. Lifetime: `duration: Infinity`, `dismissible: false`, Close only (D-02-14).                                                             |
| Design        | README Foundations "Messages" and EPIC-02 "Approved"; mockup `foundations` "Messages" and `mockup.js` `TOAST_TONES.success` for the surface. Where the mockup places the toast over the header, D-02-14 wins. Existing tokens only; box width `w-[min(calc(100vw-2rem),24rem)]` unchanged.                                                                                                                     |
| Strings       | None new. Reused: `toast.region`, `toast.dismiss`. Callers pass the title.                                                                                                                                                                                                                                                                                                                                     |
| BFF and data  | None.                                                                                                                                                                                                                                                                                                                                                                                                          |
| Accessibility | Toast is inside the polite region; never takes focus; Close reachable by keyboard (existing). Success meaning is carried by the title text, the icon is decorative (NFR-005). Toasts sit below the header, so the profile button and `LocaleToggle` are never hidden (WCAG 2.4.11).                                                                                                                            |

### Tests (Vitest + Testing Library, ADR-001; sonner store rules of web-patterns §12)

| Spec                   | Change                                                                                                                                                                                                                                                                                                                                  |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `toaster.spec.tsx`     | Replace "shows toasts at the top center" with top right: `data-y-position=top`, `data-x-position=right`, and the top/right offsets read from the list element's Sonner custom properties (the plan confirms the exact property names in `sonner` 2.0.8, desktop and mobile). (AC-1)                                                     |
| `error-toast.spec.tsx` | Add `success` to the border `it.each` (`border-success`); a `success` block like the `info` one: `bg-success-soft`, one `svg[aria-hidden="true"].text-success`, title shown, one Close button; shown through `showErrorToast` it stays after 10 min of fake time (AC-2). Existing destructive, warning and info tests unchanged (AC-3). |

### Documentation (same change)

`apps/web/docs/patterns/07-bff-errors.md`, the "Error toasts" bullet (web-patterns §7): `top-center`
becomes top right below the header (offsets above); `ErrorToastContent.tone` adds `success`
(`border-success bg-success-soft`, `CircleCheck`), for the confirmed result of an action
(Save, Restore), stays until Close; shown right before a navigation it goes through
`showErrorToast` directly, as `info` does. The index line in `web-patterns.md` changes only if it
names the position.

### Manual check M1 (C2; AC-1 visual part, AC-4)

Real browser, widths 360, about 620 and 1440 px, on an app-shell page (any `(protected)` page)
and on Login: trigger a destructive and a `success` toast; evidence = screenshots. Pass when the
toast is top right below the header (not over the profile button or `LocaleToggle`), fully inside
the viewport, with no horizontal scroll.

## Open points

- Sonner's list is 356 px wide and the toast box is 24rem (384 px): right-anchored, the box may
  overflow the right edge between about 600 and 640 px or on desktop. If M1 shows it, the fix is
  a rule on Sonner's `--width` in `src/styles/components.css` equal to the box width (no inline
  `style`, web-patterns §9); decide at implementation, then re-run M1.
- The `4rem` top offset assumes the header stays about 57 px (`h-10` controls, `py-2`); a taller
  header needs the offset changed with it.
