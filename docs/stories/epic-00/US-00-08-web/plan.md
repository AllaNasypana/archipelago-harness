---
artifact_type: implementation_plan
story: US-00-08-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-11-26T19:05:00Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-00/US-00-08-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-08-web/context.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-08-web/spec.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-08-web/spec-review.md, version: 1 }
---

# US-00-08-web — Plan

## Approach

Two small edits in `components/ui` and two spec edits. `Toaster` changes `position` to
`top-right` and passes `offset` and `mobileOffset` (both top 4rem, right 1rem; spec → Position).
`error-toast.tsx` gets a `success` entry in `TONES` and in the `tone` union; everything else
(`showErrorToast`, lifecycle, width, strings) stays, so AC-3 holds by construction. Tests: one
replaced position test and a `success` block mirroring the `info` one. The `07-bff-errors.md`
"Error toasts" bullet is updated in the same change (story Notes, R7). No new file, token, key,
dependency or Next.js API (no route or file convention is touched).

## Changes

Order: types/tone map → component → docs → tests (tests are written first by TEST_FIRST).

| #   | File (create / modify)                                  | What and why                                                                                                                                                                                                                                                    | AC          |
| --- | ------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------- |
| 1   | modify `apps/web/src/components/ui/error-toast.tsx`     | `ErrorToastContent['tone']` adds `'success'`; import `CircleCheck`; `TONES.success = { Icon: CircleCheck, box: 'border-success bg-success-soft text-foreground', icon: 'text-success' }`. No other change (no `mt-0.5`, C3; no rename, C1).                       | AC-2, AC-3  |
| 2   | modify `apps/web/src/components/ui/toaster.tsx`         | `position="top-right"`; `offset` and `mobileOffset` both `{ top: '4rem', right: '1rem' }`; `theme` and `customAriaLabel` unchanged. Both props are needed: `mobileOffset` applies at `max-width: 600px`, otherwise sonner's 16 px default applies (context R-row). | AC-1, AC-4  |
| 3   | modify `apps/web/docs/patterns/07-bff-errors.md`        | "Error toasts" bullet: `top-center` becomes "top right, top edge 4rem below the viewport top (just under the app header), 16 px from the right"; `tone` adds `success` (`border-success bg-success-soft`, `CircleCheck`) for a confirmed result (Save, Restore), stays until Close, before a navigation via `showErrorToast` directly. `web-patterns.md` index lines name no position: unchanged. | AC-1, AC-2  |
| 4   | modify `apps/web/src/components/ui/toaster.spec.tsx`    | Replace the top-center test (see matrix).                                                                                                                                                                                                                       | AC-1        |
| 5   | modify `apps/web/src/components/ui/error-toast.spec.tsx`| Add `success` to the border `it.each`; new `describe` for the success tone (see matrix).                                                                                                                                                                        | AC-2, AC-3  |

## Impact

- All ~16 consumers of `showErrorToast` / `useErrorToast` / `ErrorToast` (auth, projects create)
  keep their calls; their toasts only move to the top right. Specs of consumers do not assert the
  position (only `toaster.spec.tsx` does); the implementor greps `top-center` / `data-x-position`
  in `apps/web/src` to confirm.
- Inline alerts built from `ErrorToast` (`google-sign-in-alert.tsx`, `className="w-full"`) are
  untouched; the `success` tone is available to them but unused.
- Unchanged: `[locale]/layout.tsx` mount, `toast.region` / `toast.dismiss` keys, `useErrorToast`,
  focus behavior, `duration: Infinity`, `dismissible: false`, box width.
- Spec Open points (carried, from spec-review F1): sonner anchors an unstyled `toast.custom`
  item with `right: 0` in its 356 px list, so the 24rem box grows leftward and its right edge
  stays at the offset; no overflow expected. The `--width` fallback in `components.css` is
  dropped (it would lose to sonner's unlayered inline style; `style={{}}`/`!important` are
  banned). If M1 shows an overflow, IMPLEMENTATION returns it to SPECIFICATION; it does not pick
  a fix. A header taller than ~57 px needs the 4rem offset changed with it.
- Spec-review F3: at `max-width: 600px` sonner positions the list with `left:
  var(--mobile-offset-left)` and `width: 100%`; the 16 px right gap comes from the item's
  `calc(100% - var(--mobile-offset-left) * 2)`, with `left` at its 16 px default. The
  `mobileOffset.right` value is still passed (harmless, keeps both breakpoints explicit).
- Spec-review F4: no `theme.spec.ts` change. The title carries the meaning (NFR-005), the icon is
  decorative and exempt (`theme.spec.ts` line 74 comment); `success`/`card` 3:1 is asserted; the
  other tones sit over `background` with the same unasserted pair. Not planned; REVIEW may
  re-raise it.

## Migration

None (no Prisma, no `bff` schema change).

## Decisions

| Decision          | Choice                                                                                                                        | Why                                                                                                       |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| Position offsets  | sonner `offset` / `mobileOffset` props, fixed `4rem` top (D-02-14)                                                             | Built-in props; no runtime header measurement, no CSS override, no `style={{}}` (web-patterns §9)         |
| Success lifetime  | Same as other tones: `duration: Infinity`, Close only (D-02-14, D-01-20)                                                       | No source gives an auto-close duration; WCAG 2.2.1                                                         |
| Names             | Keep `ErrorToast*` (C1)                                                                                                        | A rename touches ~16 files; its own refactor                                                              |
| Position test     | Assert `data-x-position`/`data-y-position` plus sonner's inline custom properties on `[data-sonner-toaster]`: `--offset-top`, `--offset-right`, `--mobile-offset-top`, `--mobile-offset-right` (read via `getPropertyValue`; sonner 2.0.8 `assignOffset`, `index.mjs` ~l. 903–926) | jsdom has no layout; the properties are what sonner turns into positions (spec-review F2) |
| Libraries         | None new: `sonner` and `lucide-react` (`CircleCheck`) already installed                                                        | —                                                                                                         |
| Next.js APIs      | None used                                                                                                                      | No guide to cite                                                                                           |

## AC → test matrix

| AC   | Test level  | Test file                                                  | Cases                                                                                                                                                                                                                                                                                         |
| ---- | ----------- | ---------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC-1 | component   | `apps/web/src/components/ui/toaster.spec.tsx`              | replaces "top center": list has `data-y-position=top`, `data-x-position=right`; `--offset-top`=`4rem`, `--offset-right`=`1rem`, `--mobile-offset-top`=`4rem`, `--mobile-offset-right`=`1rem`; the other Toaster tests (region name en/uk, title in polite region, no focus, Close in tree) stay unedited |
| AC-2 | component   | `apps/web/src/components/ui/error-toast.spec.tsx`          | `success` added to the border `it.each` (`border-success`); success block like `info`: `bg-success-soft`, exactly one `svg[aria-hidden="true"].text-success`, title shown, one Close button named `Close`; via `showErrorToast` it is still present after 10 min of fake time and removed by Close and by `dismissErrorToast(id)` (use the file's existing fake-timer/store pattern, web-patterns §12) |
| AC-3 | component   | same two files, existing tests                             | destructive/warning/info tone, region, Close, focus and per-attempt tests pass unedited (regression guard); `useErrorToast` specs unedited                                                                                                                                                      |
| AC-1 (visual), AC-4 | manual M1 | recorded in `tests.md`                          | Real browser at 360, about 620, 1440 px on an app-shell `(protected)` page and on Login; trigger a destructive and a `success` toast (e.g. a temporary dev call, not committed); pass when the toast is top right below the header (not over the profile button or `LocaleToggle`), fully inside the viewport, no horizontal scroll. Evidence: one screenshot per width and page, plus the toast's right-edge gap (16 px). Planned as `not met` until made; non-blocking at REVIEW if automated tests cover the AC, listed first under "For the human: Before accepting". |

## Checks

Beyond the baseline (`pnpm --filter @archipelago/web prisma:generate`, `lint`, `typecheck`,
`test`, `build`, `pnpm format:check`):

- `pnpm --filter @archipelago/web test -- src/components/ui/toaster.spec.tsx src/components/ui/error-toast.spec.tsx src/hooks`
- `grep -rn "top-center\|data-x-position" apps/web/src` returns no stale top-center assertion.
- `apps/web/docs/patterns/07-bff-errors.md` no longer says `top-center` and names `success`.
