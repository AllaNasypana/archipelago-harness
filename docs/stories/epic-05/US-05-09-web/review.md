---
artifact_type: review
story: US-05-09-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-13T00:30:15Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-05/US-05-09-web/story.md, version: 3 }
  - { path: docs/stories/epic-05/US-05-09-web/context.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-09-web/spec.md, version: 4 }
  - { path: docs/stories/epic-05/US-05-09-web/plan.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-09-web/tests.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-09-web/implementation.md, version: 3 }
  - { path: docs/stories/epic-05/US-05-03-web/spec.md, version: 4 }
verdict: PASS
---

# US-05-09-web — Review

## Verdict

PASS — every check passes, every AC of spec v4 (orange fill to the value, grey rest, D-05-13
amended) has a passing test with the real-browser parts deferred, the diff is exactly the plan's
four files, and there are no blocking findings.

## Checks

| Command                                          | Exit | Result                                                                                                                                                         |
| ------------------------------------------------ | ---- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm db:up`                                     | 0    | postgres, mailpit healthy                                                                                                                                      |
| `pnpm --filter @archipelago/api prisma:generate` | 0    | generated                                                                                                                                                      |
| `pnpm --filter @archipelago/web prisma:generate` | 0    | generated                                                                                                                                                      |
| `pnpm format:check`                              | 0    | All matched files use Prettier code style                                                                                                                      |
| `pnpm turbo run lint typecheck test build`       | 0    | 12/12 tasks (11 cached, web build fresh); web 585 files / 10605 tests, api 131 / 3053 passed                                                                   |
| lint warnings in the diff's files                | –    | none; web lint's 3 warnings are in `priority-field/index.tsx`, `edit-goal.spec.tsx`, `edit-project.spec.tsx` (outside the diff)                                |
| `pnpm --filter @archipelago/web test:int`        | 0    | 20 files, 340 tests passed                                                                                                                                     |
| `node scripts/pattern-check.mjs 0e18623`         | 0    | nothing found; 0 lines to fix                                                                                                                                  |
| built CSS (`apps/web/.next/static/chunks/*.css`) | –    | `:where(:disabled) .in-disabled\:opacity-60{opacity:.6}`; both track rules `background-color:#0000` (transparent); thumbs `var(--primary)`; ring `var(--ring)` |
| test file SHA-256 vs `tests.md`                  | –    | both files match; no test repairs                                                                                                                              |

## AC coverage

| AC   | Test                                                                                                                                                                                                                                                                                            | Passing |
| ---- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- |
| AC-1 | `theme.spec.ts` "replaces the native drawing, shows the focus ring and is 24 px tall"; dialog spec "draws the slider with range-slider, not the browser accent color"; real browsers deferred                                                                                                   | yes     |
| AC-2 | `theme.spec.ts` "draws the %s as a transparent track over the ProgressBar fill" (×2), "draws the %s as a --primary circle" (×2), "has no ::-moz-range-progress fill…"; dialog spec "draws a decorative progress bar…", "shows 40 at open…", "follows a valid typed value…"; existing `primary on card` | yes     |
| AC-3 | `theme.spec.ts` "dims to 60% with the not-allowed cursor and keeps pointer events"; dialog spec "draws a decorative progress bar in the slider fieldset, dimmed with it"; existing `update-progress-states.spec.tsx` `toBeDisabled()` (stale, locked), unedited                                  | yes     |
| AC-4 | dialog spec "adds no Tab stop and no name", "follows a valid typed value and keeps the last valid one for invalid text"; existing, unedited: dialog spec (min/max/step, first focus, sync, Tab wrap, Enter), hook spec, states spec (focus after reload); native keys deferred (R7)              | yes     |

## Findings

| #   | Severity     | Part     | File:line                                                     | Finding                                                                                                                                                                                                                                                                       | Fix                                                                                                                                                         |
| --- | ------------ | -------- | ------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1  | non-blocking | Patterns | `apps/web/src/styles/utilities.css:29`                        | Pattern 9 table homes an interactive element in `components/ui/<name>/`; the slider's look is a `@utility`. Spec "Where the styles live" justifies it (one input, used once).                                                                                                | Owner's choice: (a) keep the utility; (b) a `components/ui/range-slider/` primitive (input + bar row) when a second range input appears.                    |
| F2  | non-blocking | Patterns | `apps/web/src/styles/utilities.css:29`                        | 9a Disabled says "60% opacity, no pointer events"; the slider keeps pointer events so story AC-3's not-allowed cursor shows (as `fieldSurface`). Spec-decided.                                                                                                                | None now; optionally word 9a Disabled so a native control with the not-allowed cursor is a stated case.                                                     |
| F3  | non-blocking | Patterns | `apps/web/src/features/goals/.../update-progress-form.tsx:112` | `ProgressBar className="block max-w-none"`: pattern 9 says its `className` "sets placement only", while `components.css` says "the caller sets the value, the size and the placement"; `max-w-none` is sizing. Spec-decided (the dialog row is wider than `max-w-md`). | None now; optionally align the pattern 9 line with the `components.css` comment ("size and placement").                                                     |

Notes (no finding): the diff matches plan Changes #1–#4 with no deviation; no Next.js API, file
convention or config; no string, BFF, session, api-client or dependency change; only `apps/web`.
Stacking holds: the bar wrapper is `absolute` + `pointer-events-none` before the `relative` input,
so the input (transparent track) paints over the fill and takes every pointer event; `top-2`
centres the 8 px bar in the 24 px box, `-mt-1.5` centres the 20 px webkit thumb on the 8 px
track. `max-w-none` (utilities layer) beats `.progress-bar`'s `max-w-md` (components layer).
`initialFocus="input[type=range]"` still matches (the bar is a `<progress>`).
`goal-progress.spec.tsx` (no `progressbar` on Goal Details) still passes: the bar is
`aria-hidden` and mounts only with the dialog.

## Promote

None. `range-slider` and the fill-under-slider row serve the only range input in `apps/web`
(`grep type="range"`: one hit); a pattern 9 line pays off only when a second one is added (spec
Open points).

## For the human

- Deferred to the epic's verification pass: 6 check(s), `tests.md` → Deferred manual checks
  (US-05-10-ops: ring in Chrome / Firefox / Safari incl. default Safari, the orange fill and grey
  rest with the fill end under the thumb, disabled look, native keys, 320 px).
- Look at: the slider row in `update-progress-form.tsx` (lines 110–125) and `@utility
  range-slider` in `utilities.css`.
- Residual risk: jsdom sees classes and the bar's `value`, not drawing; that the fill end stays
  under the thumb and the track is centred the same in WebKit and Gecko is proven only by the
  manual pass.
- F1–F3: decide at acceptance whether pattern 9 / 9a get a wording change; none is required.
- Follow-up outside the workflow: `docs/design/` (README "accent color", `progress.js`
  `accent-primary`) to D-05-13 amended, as the owner said.
