---
artifact_type: implementation_report
story: US-05-11-web
layer: web
version: 3
status: APPROVED
updated_at: 2026-12-13T21:13:47Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-05/US-05-11-web/story.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-11-web/spec.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-11-web/plan.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-11-web/tests.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-09-web/spec.md, version: 4 }
feedback:
  - { at: 2026-12-13T21:06:29Z, from: IMPLEMENTATION, key: test_gap }
  - { at: 2026-12-13T21:12:23Z, from: REVIEW, key: implementation_issues }
---

# US-05-11-web — Implementation

Verdict: `PASS`. Plan rows 1-3 are done; review F1 and F3 are fixed; all checks pass.

## Feedback addressed

| Finding (review.md v1)                      | Change                                                                                                                                                                                                                                                                       |
| ------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1 `status === 'stale'` written three times | `use-update-progress-form.ts`: `const isStale = status === 'stale'` beside `isLocked`; used in `handleDisabledMouseDown` and in the returned `isStale`. The `useEffect` that branches on `status` (stale / locked) is left as it was, as the finding names only 166 and 238. |
| F3 `parentElement!` in four new presses     | Test repair (below): local helper `wrapper(el)` in `update-progress-states.spec.tsx` that throws when `parentElement` is `null`; the four `fireEvent.mouseDown(...)` calls use it. No expectation changed.                                                                   |
| F2 (non-blocking)                           | No change, as the review says.                                                                                                                                                                                                                                               |

## Changes

Paths under `apps/web/src/`.

| File                                                                   | Change                                                                                                                                                                               | AC         |
| ---------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------- |
| `styles/utilities.css`                                                 | `range-slider`: dropped `disabled:opacity-60` and `disabled:cursor-not-allowed`; added `disabled:pointer-events-none`, `:disabled` webkit and moz thumb blocks (`bg-input`); comment | AC-1, AC-2 |
| `features/goals/hooks/use-update-progress-form.ts`                     | `isStale` constant; `handleDisabledMouseDown` (prevents `mousedown` only while `isStale \|\| isLocked`); returned                                                                    | AC-1, AC-3 |
| `features/goals/components/goal-details-gate/update-progress-form.tsx` | slider row and a new % field wrapper take `in-disabled:cursor-not-allowed` + `onMouseDown`; `Input` class `numeric disabled:pointer-events-none`; `xs:max-w-28` moved to the wrapper | AC-1, AC-3 |

No stub existed (tests.md → Stubs: None). Deferred manual checks (tests.md) left for US-05-12-ops.

## Deviations from the plan

None.

## Green run

- `pnpm turbo run lint typecheck test --filter=@archipelago/web`: 5/5 tasks successful; 585 files,
  10611 tests passed, 0 failed. Lint: 0 errors, 3 warnings, all in files this story does not
  touch (`priority-field`, `edit-goal.spec`, `edit-project.spec`).
- `node scripts/pattern-check.mjs --gate`: nothing found, 0 lines to fix.

## Test repairs

| File                                                                          | What changed                                                                                                                                                                                                                                                                                                         | Why it is technical                                                                                                                                                                                                                                                                                                          |
| ----------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `features/goals/components/goal-details-gate/update-progress-states.spec.tsx` | Added `const wrapper = (el: HTMLElement) => …` after `closeButtons` (returns `el.parentElement`, throws `'The control has no wrapper'` on `null`); lines `fireEvent.mouseDown(slider().parentElement!)` / `(field().parentElement!)` in the stale and locked tests now pass `wrapper(slider())` / `wrapper(field())` | Removes the non-null assertions that `apps/web/AGENTS.md` → Strict TypeScript forbids (review F3). Same element pressed, same `toBe(false)` and focus assertions, same cases; no expectation changed. New SHA-256: `d0951e672006e294801ea85b6eba956c095f893ee2285c84b806fe791e7c3da4` (tests.md hash is the pre-repair one). |

## Notes for review

- Pattern self-check: the handler lives in the form's hook (08); styles stay in the utility, tokens
  only (09); `in-disabled:cursor-not-allowed` on two wrappers of one component is one utility, not a
  repeated set; the wrappers have no role, click or key handler (9a).
- The `toHaveClass` lines still read `slider().parentElement` (no assertion operator, no type
  error); only the four `!` uses were changed.
- jsdom cannot show the real focus move; the real-browser result is the deferred manual check.
- Review P1 (9a Disabled exception) is the owner's promote decision at acceptance.
