---
artifact_type: test_report
story: US-05-11-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-13T21:07:30Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-05/US-05-11-web/story.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-11-web/spec.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-11-web/plan.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-09-web/spec.md, version: 4 }
feedback:
  - { at: 2026-12-13T21:06:29Z, from: IMPLEMENTATION, key: test_gap }
---

# US-05-11-web — Tests

## Feedback addressed

| Item (implementation.md → Blocking) | Change |
| ----------------------------------- | ------ |
| 1. `user.pointer` press cannot pass: user-event 14.6.8 `isDisabled()` is true inside a disabled `fieldset`, so `mouse.down()` skips `mousedown` and always calls `focusElement` (confirmed in `system/pointer/mouse.js` l.73-76, `utils/misc/isDisabled.js`) | Both states tests press with `fireEvent.mouseDown(slider().parentElement!)` / `(field().parentElement!)` and expect `false` (default prevented); focus and class assertions kept. One-line comment says why. |
| 2. The fix itself | Applied as named. Deviation from spec → Design → Tests ("the press is `harness.user.pointer`"): that premise is false for this helper; the AC-1 testable part (press on each wrapper keeps the focus) is unchanged. jsdom has no focus default action for `fireEvent`, so the "not prevented → focus moves" half is carried by the `false` return; the real-browser focus stays a deferred manual check. |

## Tests

Paths under `apps/web/src/`; `gate/` = `features/goals/components/goal-details-gate/`.

| AC       | Test file                              | Test name                                                                                                 | Level        |
| -------- | -------------------------------------- | --------------------------------------------------------------------------------------------------------- | ------------ |
| AC-1, 2  | `styles/theme.spec.ts`                 | takes no pointer events and no 60% on the input itself (replaces "dims to 60% ...")                       | update (CSS) |
| AC-2     | `styles/theme.spec.ts`                 | draws the disabled %s as a solid --input circle (webkit, moz)                                             | new (CSS)    |
| AC-1, 2  | `gate/update-progress-states.spec.tsx` | keeps the focus on Reload when the pointer presses the disabled slider or field                           | new (comp.)  |
| AC-1     | `gate/update-progress-states.spec.tsx` | keeps the focus on Close when the pointer presses the disabled slider or field                            | new (comp.)  |
| AC-3     | `gate/update-progress-dialog.spec.tsx` | does not prevent a press on the enabled slider or field                                                   | new (comp.)  |
| AC-3     | `gate/update-progress-dialog.spec.tsx` | focuses the enabled field on a click                                                                      | new (comp.)  |

The `describe` title of the slider utility block in `theme.spec.ts` also names this story. The
stale test checks the bar wrapper (`slider().previousElementSibling`) keeps `in-disabled:opacity-60`
(plan row AC-2, component).

## Stubs

None. No production file is touched; the tests need no new export.

## Red run

`pnpm exec vitest run` on the three files, exit 1; 5 new/updated tests fail, 0 setup errors.

- theme: "takes no pointer events ..." — `toContain('disabled:pointer-events-none')`, body still has
  `disabled:cursor-not-allowed disabled:opacity-60`.
- theme: two "draws the disabled %s ..." — `:disabled::-webkit-slider-thumb` / `:disabled::-moz-range-thumb` block not found.
- states: stale "keeps the focus on Reload ..." — `toHaveFocus()` on Reload fails after the press on
  the slider row (focus moved to the panel).
- states: locked "keeps the focus on Close ..." — `activeElement` is the dialog panel, not the
  focused Close button.
- The two states lines are round 1 (`user.pointer`, which no code could turn green); round 2 is
  under Green on entry.

## Green on entry

Round 2: the two repaired states tests pass on entry, since IMPLEMENTATION added
`handleDisabledMouseDown`. Mutation check: with line 166 of `use-update-progress-form.ts`
changed to not call `preventDefault` (restored after, hash identical), both fail at
`expect(fireEvent.mouseDown(...)).toBe(false)` (expected `false`, received `true`).
`pnpm exec vitest run src/styles/theme.spec.ts src/features/goals/components/goal-details-gate/`:
17 files, 509 tests pass. ESLint on the file: clean; `pattern-check --gate`: nothing found.

Round 1:

Both AC-3 tests of `update-progress-dialog.spec.tsx` (106 tests pass) are guards of unchanged
behavior: the code has no `mousedown` handler yet, so an enabled press is not prevented and the
click focuses the field. They fail if IMPLEMENTATION cancels `mousedown` without the
`fieldset`-disabled guard (spec → Components). Existing cases stay green.

## Deferred manual checks

Run by US-05-12-ops as runbook rows; they replace US-05-09-web's AC-3 row "slider and fill at 60%
opacity". Browsers: Chrome, Firefox, Safari (Tab switch on).

| AC   | Steps                                                                                                                                                         | Expected                                                                                                           | Evidence to capture                                  |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------- |
| AC-1 | PR-17 (stale): open Update Progress on a goal, change it elsewhere, Save to get the stale dialog; Tab to Reload; move the pointer over slider and % field; press and release on thumb, track, field | Focus and ring stay on Reload after each; not-allowed cursor over slider and field; Tab still skips both          | Per browser: observation per step; screenshot of ring |
| AC-1 | PR-19 (locked): archive the goal elsewhere, Save to get the locked dialog; focus on Close; same moves and presses                                              | Focus and ring stay on Close; not-allowed cursor over both; Tab still skips both                                   | Same                                                 |
| AC-2 | PR-24 (5) during PR-17, (6) during PR-19: look at the slider at the stale / locked value                                                                       | Solid grey thumb, no orange strip through it; fill to the thumb at 60%; grey rest; field at 60%                    | Per browser: zoomed screenshot of the thumb          |
| AC-3 | PR-17 after Reload: press and drag the slider; Tab away and back                                                                                               | Focus on slider with ring; orange thumb and fill (D-05-13); dragging moves field and fill                          | Per browser: observation; screenshot                 |

## Test file hashes

| Test file                                                                                       | SHA-256                                                          |
| ----------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| `apps/web/src/styles/theme.spec.ts`                                                             | 229efa4b2f787737efd6cb2594300adbfc5879d41fb1e81b885a7a5549380c14 |
| `apps/web/src/features/goals/components/goal-details-gate/update-progress-states.spec.tsx`      | bc07317364a0cc1081e27b31e3bb659e14de6e94ca612856483906ab17c681f2 |
| `apps/web/src/features/goals/components/goal-details-gate/update-progress-dialog.spec.tsx`      | 87cb4159ba0004298003dfdde3abb48e1ffd9287496fabf3d0c6e5da770ed491 |
