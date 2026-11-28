---
artifact_type: test_report
story: US-00-08-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-11-26T18:45:28Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-00/US-00-08-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-08-web/spec.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-08-web/plan.md, version: 1 }
---

# US-00-08-web — Tests

## Tests

| AC | Test file | Test name | Level |
| --- | --- | --- | --- |
| AC-1 | `apps/web/src/components/ui/toaster.spec.tsx` | shows toasts at the top right with the header offsets on desktop and mobile (replaces "top center"; `data-y/x-position`, `--offset-top/right`, `--mobile-offset-top/right` = 4rem / 1rem) | component |
| AC-2 | `apps/web/src/components/ui/error-toast.spec.tsx` | `success` row added to "uses the %s tone border without relying on color alone" (`border-success`) | component |
| AC-2 | same | ErrorToast success tone: uses the success surface, one decorative success-coloured icon, the title and one Close button | component |
| AC-2 | same | ErrorToast success tone: is shown through showErrorToast, stays after 10 minutes and is removed by Close | component |
| AC-2 | same | ErrorToast success tone: is removed by dismissErrorToast(id) | component |
| AC-3 | both files, existing tests | destructive / warning / info, region, Close, focus, lifecycle tests: unedited regression guard (all pass) | component |
| AC-1 (visual), AC-4 | manual M1 | see below | manual |

### Manual check M1 (not met)

Real browser at 360, about 620 and 1440 px, on an app-shell `(protected)` page and on Login. Trigger a
`destructive` and a `success` toast (temporary dev call, not committed). Pass: toast top right below
the header (not over the profile button or `LocaleToggle`), fully inside the viewport, right gap 16 px,
no horizontal scroll. Evidence: one screenshot per width and page. Status: **not met**.

## Stubs

None. `success` is a type error for TS only; Vitest does not typecheck, so no stub was needed.

## Red run

`pnpm --filter @archipelago/web test` (the path filter is not applied by the script, the whole suite ran),
exit 1. 2828 passed, 5 failed, all new or changed:

- toaster: top right with offsets: `data-x-position` is `center`, not `right` (position not moved).
- error-toast: `success` border row: `TONES.success` undefined (`Cannot destructure 'Icon'`).
- success surface/icon/title/Close: same `TONES.success` undefined.
- success via `showErrorToast`, stays 10 min, Close: the toast render throws, title never appears.
- success removed by `dismissErrorToast(id)`: same cause.

Two unhandled errors in the run are the same `TONES.success` TypeError thrown inside the sonner render.
They disappear once the tone exists.

## Green on entry

Not a re-entry. AC-3 tests (existing) pass by design.

## Test file hashes

| Test file | SHA-256 |
| --- | --- |
| `apps/web/src/components/ui/toaster.spec.tsx` | `c7cbed1b08a7aa9dbd61d088f2ae50e91a4f26e93bbdf531f784cbf4a31b9856` |
| `apps/web/src/components/ui/error-toast.spec.tsx` | `f5f6e1a3ef250e44ac3d44ece131b252caf8275d780f73da1cf484d480bbf932` |
