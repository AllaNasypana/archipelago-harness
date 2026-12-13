---
artifact_type: implementation_plan
story: US-05-11-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-13T21:10:00Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-05/US-05-11-web/story.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-11-web/context.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-11-web/spec.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-11-web/spec-review.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-09-web/spec.md, version: 4 }
---

# US-05-11-web — Plan

## Approach

Three small edits in the `goals` feature and the shared utility. The `range-slider` utility drops
`disabled:opacity-60` and the dead `disabled:cursor-not-allowed`, gains `disabled:pointer-events-none`
and two `:disabled` thumb blocks with `bg-input` (AC-2, C1). The form's hook returns
`handleDisabledMouseDown`, which cancels `mousedown` only while the fieldset is disabled. The form
puts that handler and `in-disabled:cursor-not-allowed` on the slider's row and on a new wrapper
around the % field, because a press on a `pointer-events-none` control lands on its wrapper (AC-1,
C3). The enabled path is untouched since the guard returns early (AC-3). No new file, token or string.

## Changes

| # | File (modify) | What and why | AC |
| - | ------------- | ------------ | -- |
| 1 | `apps/web/src/styles/utilities.css` | `@utility range-slider`: input classes become `focus-ring h-6 cursor-pointer appearance-none rounded-full bg-transparent disabled:pointer-events-none`; add `&:disabled::-webkit-slider-thumb { @apply bg-input; }` and `&:disabled::-moz-range-thumb { @apply bg-input; }` after their enabled blocks; extend the utility's comment (grey `--input` thumb, no pointer events, row draws the cursor, D-05-14), lines <= 100. | AC-1, AC-2 |
| 2 | `apps/web/src/features/goals/hooks/use-update-progress-form.ts` | Add `type MouseEvent` to the `react` import; new `handleDisabledMouseDown(event: MouseEvent<HTMLDivElement>): void` calling `event.preventDefault()` only when `status === 'stale' \|\| isLocked`; return it. One-line doc comment (why `mousedown`, why guarded). | AC-1, AC-3 |
| 3 | `apps/web/src/features/goals/components/goal-details-gate/update-progress-form.tsx` | Destructure `handleDisabledMouseDown`. Slider row `div`: `className="relative in-disabled:cursor-not-allowed"` + `onMouseDown`. Wrap the % `Input` in `<div className="w-full min-w-0 xs:max-w-28 in-disabled:cursor-not-allowed" onMouseDown=...>`; `Input` className becomes `numeric disabled:pointer-events-none`. Bar wrapper, `%` span, hint `p`, DOM order unchanged. | AC-1, AC-3 |

Generated code: none. Tests are in the matrix (TEST_FIRST writes them).

## Impact

- Existing: `theme.spec.ts` case "dims to 60% ..." (AC-3 of US-05-09-web) asserts the old classes and
  must change (matrix `update`). The other existing tests listed in spec → Tests → Existing stay
  unedited; the `block('::-webkit-slider-thumb')` regex does not match the new `&:disabled::` blocks.
- `Input` is a shared component, but only this one `className` changes; `fieldSurface` and other
  disabled fields keep pointer events (spec Out of scope).
- The field wrapper takes `xs:max-w-28`; inside the flex row the wrapper is the flex child, so field
  width at every breakpoint is unchanged (no PR-23 re-run).
- Enabled behavior (focus, drag, `focus-ring`, field sync) is unchanged: the guard returns before
  `preventDefault`.
- Spec-review F2 (9a Disabled wording) is the owner's promote decision at acceptance, not a plan step.

## Patterns

| § | Topic | How the plan follows it (Changes #) |
| - | ----- | ----------------------------------- |
| 08 | File roles | The handler has a side effect, so it lives in the form's hook, not the component: #2, #3. No new file, type or util. |
| 09 | Styles | Slider styles stay in `@utility range-slider`, tokens only, no hex, `style={{}}` or `!important`: #1. `in-disabled:cursor-not-allowed` on two wrappers in one component is one utility, not a repeated set: #3. |
| 09a | Interactive elements | Disabled control takes `disabled:pointer-events-none` itself, no `transition`; the wrappers are not actions (no role, click or key handler), so "never a clickable div" does not apply: #1, #3. |
| 10a | Form primitives | `Input` and `register('progress')` props unchanged apart from `className`: #3. |
| 12 | Tests | Role queries (`slider()`, `field()`), wrapper via `parentElement`, `user.pointer` for the press, `fireEvent.mouseDown` for "not prevented": matrix. |

## Migration

None.

## Decisions

- `onMouseDown` + `preventDefault` on wrappers, not `pointerdown` and not a `focus` redirect: the
  focus move is the default action of `mousedown` (spec → Components). Chosen over a `blur` handler
  because it never lets the focus leave.
- No Next.js API, file convention or config is used, so no Next.js doc is cited.
- No library, ADR or project-wide convention is introduced.

## AC → test matrix

| AC | Test level | Test file | Cases (incl. boundaries) |
| -- | ---------- | --------- | ------------------------ |
| AC-1 | unit (CSS) | `apps/web/src/styles/theme.spec.ts` | `update` "dims to 60% ..." → retitled; body contains `disabled:pointer-events-none`, not `disabled:opacity-60` |
| AC-2 | unit (CSS) | `apps/web/src/styles/theme.spec.ts` | new `it.each` for `:disabled::-webkit-slider-thumb`, `:disabled::-moz-range-thumb`: block holds `bg-input`; enabled thumb cases still `bg-primary` (existing) |
| AC-1 | component | `apps/web/src/features/goals/components/goal-details-gate/update-progress-states.spec.tsx` | stale, focus on Reload: press on `slider().parentElement`, then `field().parentElement` keeps focus on Reload; both wrappers have `in-disabled:cursor-not-allowed`; `field()` has `disabled:pointer-events-none`; `slider()` has `range-slider`; locked, focus on Close: same presses keep focus on Close |
| AC-2 | component | same file | bar wrapper (`slider()` row's first child) keeps `in-disabled:opacity-60` |
| AC-3 | component | `apps/web/src/features/goals/components/goal-details-gate/update-progress-dialog.spec.tsx` | `fireEvent.mouseDown(slider())` and `(field())` return `true`; `user.click(field())` focuses it; existing cases (spec → Tests → Existing) pass unedited |
| AC-1 | manual, deferred | `tests.md` → Deferred manual checks | PR-17 stale / PR-19 locked: focus on Reload / Close, hover and press thumb, track, field in Chrome, Firefox, Safari (Tab switch on); expect focus ring stays, not-allowed cursor, Tab skips both |
| AC-2 | manual, deferred | same | PR-24 (5)/(6): solid grey thumb, no orange strip, fill 60%, field 60% in three browsers |
| AC-3 | manual, deferred | same | PR-17 after Reload: press and drag, orange thumb and fill, ring on Tab |

## Checks

- `pnpm --filter @archipelago/web prisma:generate` once, then
  `pnpm turbo run lint typecheck test --filter=@archipelago/web`.
- `node scripts/pattern-check.mjs --gate`.
