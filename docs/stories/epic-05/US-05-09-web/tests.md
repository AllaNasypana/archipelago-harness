---
artifact_type: test_report
story: US-05-09-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-13T01:00:00Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-05/US-05-09-web/story.md, version: 3 }
  - { path: docs/stories/epic-05/US-05-09-web/spec.md, version: 4 }
  - { path: docs/stories/epic-05/US-05-09-web/plan.md, version: 1 }
---

# US-05-09-web — Test report

## Tests

| AC               | Test file                                                                                  | Test name                                                                                | Level          |
| ---------------- | ------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------- | -------------- |
| AC-2             | `apps/web/src/styles/theme.spec.ts`                                                        | draws the %s as a transparent track over the ProgressBar fill (AC-2), both engines       | unit, `update` |
| AC-2             | `apps/web/src/styles/theme.spec.ts`                                                        | has no ::-moz-range-progress fill, no hex colour and no !important (AC-2)                | unit, `update` |
| AC-1, AC-2, AC-3 | `apps/web/src/styles/theme.spec.ts`                                                        | body, disabled and thumb cases (existing, unchanged)                                     | unit           |
| AC-1, AC-2       | `.../goal-details-gate/update-progress-dialog.spec.tsx`                                    | draws the slider with range-slider, not the browser accent color (existing)              | component      |
| AC-2, AC-3       | `.../goal-details-gate/update-progress-dialog.spec.tsx`                                    | draws a decorative progress bar in the slider fieldset, dimmed with it                   | component      |
| AC-2, AC-4       | `.../goal-details-gate/update-progress-dialog.spec.tsx`                                    | shows 40 at open and follows a slider change                                             | component      |
| AC-2, AC-4       | `.../goal-details-gate/update-progress-dialog.spec.tsx`                                    | follows a valid typed value and keeps the last valid one for invalid text (70, abc, 101) | component      |
| AC-4             | `.../goal-details-gate/update-progress-dialog.spec.tsx`                                    | adds no Tab stop and no name                                                             | component      |
| AC-3, AC-4       | `update-progress-dialog.spec.tsx`, `update-progress-states.spec.tsx`, hook spec (existing) | spec "Existing, unedited" list, `toBeDisabled()` in stale and locked                     | component      |

The new dialog cases sit in a `describe` nested in "UpdateProgressDialog slider look". The
stale/locked dim is asserted through the bar's wrapper class and shared `fieldset` (jsdom sees no
computed opacity).

## Stubs

None.

## Red run

`pnpm exec vitest run` on the two files (apps/web): exit 1, 6 failed, 172 passed.

- theme.spec `draws the ::-webkit-slider-runnable-track as a transparent track…`: `bg-transparent` expected, block holds `bg-input`.
- theme.spec `draws the ::-moz-range-track as a transparent track…`: same.
- dialog `draws a decorative progress bar…`, `shows 40 at open…`, `follows a valid typed value…`, `adds no Tab stop…`: no element with role `progressbar` (hidden) in the dialog.

`node scripts/pattern-check.mjs --gate`: nothing to fix. eslint on both files: no warnings.

## Deferred manual checks

Run by US-05-10-ops (runbook rows in brackets); light theme, dialog opened from a Goal at 40.

| AC      | Steps                                                                                            | Expected                                                                                                          | Evidence to capture                    |
| ------- | ------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------- | -------------------------------------- |
| AC-1    | Chrome, Firefox, Safari (Tab switch on): open Update Progress, Tab/Shift+Tab to the slider (PR-8, PR-9) | 2px `--ring` ring on the slider, like Cancel and Save Progress                                            | screenshot per browser                 |
| AC-1    | Default Safari: same with plain Tab, then Option+Tab                                             | ring on the slider whenever it has the focus                                                                      | screenshot, note which key reached it  |
| AC-2    | Chrome, Firefox, Safari: drag or type 0, 26, 50, 67, 100                                         | orange fill left to thumb, light grey after, orange circle thumb centred on the bar, fill end under the thumb     | screenshot per browser and value       |
| AC-3    | Chrome, Firefox, Safari: stale (PR-17), then locked (PR-19)                                      | slider and fill at 60% opacity, not-allowed cursor on hover, skipped by Tab                                       | screenshot, cursor note                |
| AC-4    | Chrome, Firefox, Safari: focus the slider; arrows, Page Up/Down, Home/End                        | ±1, ±10, 0, 100; the field and fill follow                                                                        | observed values per key                |
| NFR-006 | Chrome at 320 px (PR-23)                                                                         | no horizontal scroll; the bar spans the slider                                                                    | screenshot                             |

## Test file hashes

| Test file                                                                                    | SHA-256                                                          |
| -------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| `apps/web/src/styles/theme.spec.ts`                                                          | ea10ce2970f63c1be057d5d93aa32f3928b0f9b30d39882ffc8029036c1710f5 |
| `apps/web/src/features/goals/components/goal-details-gate/update-progress-dialog.spec.tsx`   | 60008931f3cfa4321e51ded5a6bbdd4a9c653d150fd68bbbd510d32b0ce7f5bf |
