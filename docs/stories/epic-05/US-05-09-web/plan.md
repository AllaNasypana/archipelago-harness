---
artifact_type: implementation_plan
story: US-05-09-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-13T00:40:00Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-05/US-05-09-web/story.md, version: 3 }
  - { path: docs/stories/epic-05/US-05-09-web/context.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-09-web/spec.md, version: 4 }
  - { path: docs/stories/epic-05/US-05-09-web/spec-review.md, version: 4 }
  - { path: docs/stories/epic-05/US-05-03-web/spec.md, version: 4 }
---

# US-05-09-web — Implementation plan

## Approach

Two source files change; no hook, type, request, string or `components/ui` change (spec → Components).
`range-slider` in `utilities.css` already draws the input body, thumb and focus ring; its two track
blocks switch from `bg-input` to `bg-transparent`. In `update-progress-form.tsx` the slider gets a
`relative` row with an absolutely placed, pointer-transparent wrapper holding the existing
`ProgressBar` (`value={sliderValue}`) under it, so the fill (`--primary`) and rest (`--pressed`)
come from `.progress-bar` in all three browsers, with no `::-moz-range-progress` and no `style={{}}`.
The wrapper's `in-disabled:opacity-60` dims the bar when the `fieldset` is disabled. This is the
simplest way: reuse of `ProgressBar` and `.progress-bar`, one existing utility edited, one JSX row
(spec v4 → Design). The working tree already holds the earlier `bg-input` version of both files and
its tests; Changes moves them to spec v4.

## Changes

| #   | File (create / modify)                                                                           | What and why                                                                                                                                                                                                                                                                                                | AC                |
| --- | ------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------- |
| 1   | `apps/web/src/styles/utilities.css` (modify)                                                     | `@utility range-slider`: `::-webkit-slider-runnable-track` and `::-moz-range-track` use `bg-transparent` instead of `bg-input`; the input body, thumbs, `disabled:*` and `focus-ring` stay (spec → Where the styles live). The comment line says the track is transparent over a `ProgressBar`, within 100 cols | AC-1, AC-2, AC-3 |
| 2   | `apps/web/src/features/goals/components/goal-details-gate/update-progress-form.tsx` (modify)     | Wrap the slider in a row `div.relative`; before the input add `div.pointer-events-none.absolute.inset-x-0.top-2.in-disabled:opacity-60` holding `<ProgressBar value={sliderValue} className="block max-w-none" />`; the input keeps all attributes and gets `className="range-slider relative block w-full"`. Import `ProgressBar` from `@/components/ui/progress-bar` | AC-2, AC-3, AC-4 |
| 3   | `apps/web/src/styles/theme.spec.ts` (modify)                                                     | Tests for #1 (see matrix; written by TEST_FIRST)                                                                                                                                                                                                                                                            | AC-2              |
| 4   | `apps/web/src/features/goals/components/goal-details-gate/update-progress-dialog.spec.tsx` (modify) | Tests for #2 (see matrix; written by TEST_FIRST)                                                                                                                                                                                                                                                            | AC-2, AC-3, AC-4 |

No `progress-bar` change: `.progress-bar` (`components.css`) and `ProgressBar` are reused as is. No
new class set is repeated: `range-slider` is the single home of the slider's look (pattern 9), and
the wrapper's three placement classes appear once, in one component.

## Impact

- `goal-progress.spec.tsx` asserts zero `progressbar` roles on the details page: unaffected, the
  new bar is `aria-hidden` and only mounts with the dialog.
- Existing dialog and states tests (spec → Tests → Existing) need no change: the input keeps its
  role, name, attributes and `toBeDisabled()` behavior; `initialFocus="input[type=range]"` still
  matches because the bar is a `<progress>`, not an `input`.
- Tab order is unchanged: `<progress>` is not focusable, and the wrapper has no `tabindex`.
- `use-update-progress-form.ts` is untouched; the bar reads the same `sliderValue`.
- Behavior that must not change: native range keys, sync with the field, last valid value for
  invalid text, first focus on the slider, no new string (BR-032).
- Real-browser look and ring: deferred (matrix), run by US-05-10-ops.

## Patterns

| §   | Topic                      | How the plan follows it (Changes #)                                                                                                                                                         |
| --- | -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 8   | File roles                 | The form file only renders; `sliderValue` stays in the hook: #2. The look is CSS in `utilities.css`: #1.                                                                                     |
| 9   | Styles                     | Tokens only, no `style={{}}`, hex or `!important`; the fill is the decorative `ProgressBar` with a placement-only `className` (`block max-w-none`) and no inline width: #1, #2.            |
| 9a  | Interactive elements       | `focus-ring` on `:focus-visible`, `outline-hidden`; disabled look `opacity-60` plus the not-allowed cursor (a native control in a disabled `fieldset` keeps its pointer, as `fieldSurface`): #1, #2 |
| 10  | Localization               | No new string; the bar is `aria-hidden` with no name: #2.                                                                                                                                    |
| 12  | Tests                      | Elements by role (`slider()`, `getByRole('progressbar', { hidden: true })`); class assertions are the only look jsdom sees, the rest is a deferred manual row: #3, #4.                       |

## Migration

None.

## Decisions

- No library, dependency, Next.js API, file convention or config flag is used, so no Next.js
  guide is cited (spec → Route). No ADR is needed: D-05-13 (amended) covers the look.
- `in-disabled:` variant: Tailwind 4.3.5 compiles it to `:where(:disabled) .…` (spec, re-checked by
  the spec review); the implementor confirms the class exists in the built CSS with `pnpm build` or
  the `theme.spec.ts` read of `utilities.css`, not by a new dependency.
- Promote point at acceptance (spec → Open points): a pattern 9 line for `range-slider` and the
  fill-under-slider row, only if another feature uses a range input. Not a step of this story.

## AC → test matrix

| AC   | Test level               | Test file                                                                                              | Cases                                                                                                                                                                                                                                                                 |
| ---- | ------------------------ | ------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC-1 | unit                     | `apps/web/src/styles/theme.spec.ts` (`range-slider utility`; existing cases stay)                       | body has `focus-ring` and `appearance-none`; no `pointer-events-none` (existing)                                                                                                                                                                                      |
| AC-1 | component                | `apps/web/src/features/goals/components/goal-details-gate/update-progress-dialog.spec.tsx` (existing)   | slider has `range-slider`, not `accent-primary` (existing "draws the slider with range-slider…")                                                                                                                                                                     |
| AC-1 | manual, deferred         | `tests.md` → Deferred manual checks                                                                     | Tab to the slider in Chrome, Firefox, Safari (Tab switch on) and default Safari with Option+Tab: 2px `--ring` ring (runbook PR-8, PR-9)                                                                                                                              |
| AC-2 | unit (update)            | `apps/web/src/styles/theme.spec.ts`                                                                     | update "draws the %s as a uniform --input track (AC-2)" → both track blocks hold `bg-transparent`, not `bg-input`, title names a transparent track; update "has no filled part, no hex colour and no !important (AC-2)": keep assertions (no `::-moz-range-progress`, no hex, no `!important`), title no longer says "no filled part"; thumb cases stay (`bg-primary rounded-full`) |
| AC-2 | component                | `apps/web/src/features/goals/components/goal-details-gate/update-progress-dialog.spec.tsx`              | bar by `getByRole('progressbar', { hidden: true })` in the dialog: class `progress-bar`, `aria-hidden="true"`; value 40 at open; follows a valid typed value (e.g. 70); follows a slider change; stays at the last valid value for invalid text ("abc", "101")        |
| AC-2 | unit (existing)          | `apps/web/src/styles/theme.spec.ts`                                                                     | `primary on card reaches 4.5:1` (fill and thumb, 3:1 met); no new row                                                                                                                                                                                                 |
| AC-2 | manual, deferred         | `tests.md` → Deferred manual checks                                                                     | dialog at 40; drag or type 0, 26, 50, 67, 100 in the three browsers: orange fill to the thumb, grey rest, thumb centred, fill end under the thumb                                                                                                                   |
| AC-3 | component                | `apps/web/src/features/goals/components/goal-details-gate/update-progress-dialog.spec.tsx`              | bar's parent has class `in-disabled:opacity-60`; the bar's closest `fieldset` is the slider's closest `fieldset`                                                                                                                                                       |
| AC-3 | unit                     | `apps/web/src/styles/theme.spec.ts` (existing)                                                          | body has `disabled:opacity-60`, `disabled:cursor-not-allowed`, no `pointer-events-none`                                                                                                                                                                               |
| AC-3 | component (existing)     | `apps/web/src/features/goals/components/goal-details-gate/update-progress-states.spec.tsx`              | stale and locked: slider `toBeDisabled()` (existing, unedited)                                                                                                                                                                                                        |
| AC-3 | manual, deferred         | `tests.md` → Deferred manual checks                                                                     | stale (PR-17) and locked (PR-19): slider and fill at 60%, not-allowed cursor, skipped by Tab, in three browsers                                                                                                                                                       |
| AC-4 | component (existing)     | `update-progress-dialog.spec.tsx`, `update-progress-states.spec.tsx`, `use-update-progress-form.spec.tsx` | the spec's "Existing, unedited" list passes unedited: both at 40, first focus, valid/invalid sync, Tab wrap, Enter moves to the field, focus after reload                                                                                                            |
| AC-4 | component                | `update-progress-dialog.spec.tsx`                                                                       | the bar adds no Tab stop (the existing wrap-around test lists only slider, field, Note, Cancel, Save, Close)                                                                                                                                                          |
| AC-4 | manual, deferred         | `tests.md` → Deferred manual checks                                                                     | arrows ±1, Page Up/Down ±10, Home/End 0/100 on the slider in three browsers; field and fill follow. Native keys do not run in jsdom (spec R7)                                                                                                                         |
| NFR-006 | manual, deferred      | `tests.md` → Deferred manual checks                                                                     | 320 px in Chrome (PR-23): no horizontal scroll; the bar spans the slider                                                                                                                                                                                              |

Existing tests whose expectation changes: the two `theme.spec.ts` rows marked `update` above (they
come from the earlier implementation with `bg-input`; TEST_FIRST changes them and records their
hash). `update-progress-dialog.spec.tsx` gets only added cases.

## Checks

- `pnpm turbo run lint typecheck test --filter=@archipelago/web` (after
  `pnpm --filter @archipelago/web prisma:generate`); read the lint warnings for the changed files.
- `pnpm --filter @archipelago/web build`: the built CSS holds `in-disabled` and the two transparent
  track rules (pattern 9: tokens only).
- `node scripts/pattern-check.mjs --gate`; `pnpm exec prettier --write` on the four changed files.
- Grep: no `style=`, `accent-primary` or `bg-input` in `update-progress-form.tsx` and
  `range-slider`.
