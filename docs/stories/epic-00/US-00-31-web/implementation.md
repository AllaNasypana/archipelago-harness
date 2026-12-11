---
artifact_type: implementation_report
story: US-00-31-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-11T18:12:00Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-00/US-00-31-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-31-web/context.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-31-web/spec.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-31-web/plan.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-31-web/tests.md, version: 1 }
---

# US-00-31-web — Implementation

## Changes

Paths under `apps/web/src/features/goals/components/`.

| File                                                    | Change                                                                                                                                  | AC   |
| ------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- | ---- |
| 21 mains `<n>.tsx`                                      | `git mv` to `<n>/index.tsx` (folder map of spec)                                                                                        | AC-1 |
| 17 parts `<p>.tsx`                                      | `git mv` flat into the owning folder (`create-goal-gate`, `edit-goal-gate`, `goal-details-gate`, `goal-list-empty-gate`, `goal-fields`) | AC-1 |
| the 38 moved files                                      | Import paths only: role folders `../x` to `../../x` (hooks, utils, types, constants); cross-folder `./x` to `../x` per spec table       | AC-3 |
| `features/goals/index.ts`, `server.ts`, outside callers | Untouched (resolve to `<name>/index.tsx`)                                                                                               | AC-4 |

Specs and the guard (`component-folders.spec.ts`) were moved and extended by TEST_FIRST; not touched.

## Deviations from the plan

None.

## Green run

- `pnpm --filter @archipelago/web prisma:generate`: exit 0.
- `pnpm turbo run lint typecheck test build --filter=@archipelago/web`: exit 0, 6 tasks successful;
  test 560 files / 9817 tests passed, 0 failed.
- Layout: 21 folders in `components/`, 0 sub-folders, no flat `.tsx`; `git diff -M --stat`: 77 files
  (renames, import-path edits, and 11 comment lines rewrapped without changing words).
- Spec hashes in `tests.md` unchanged (spot-checked `goal-list/index.spec.tsx`).
- Lint: 0 errors, 3 warnings, all in HEAD (`_goal` in `edit-goal-gate/edit-goal.spec.tsx:44`,
  `_project`, `aria-invalid`), none from a line this story changed.

## Test repairs

None.

## Notes for review

- `pattern-check --width`: clean after rewrapping 11 over-width comment lines of moved files (words unchanged).
- `node scripts/pattern-check.mjs` prints §8/§9 lines (e.g. `goal-table/index.tsx:20` second
  component in a file; class sets shared with `projects` and `contributions`). They sit in files
  that moved verbatim, so git counts them as added; the story is a no-behaviour move (spec
  Out of scope: markup and styles) and the code was not edited beyond import paths.
- `features/goals` still imports nothing of `features/contributions` (D-04-29).
- `docs/runbooks/keyboard-verification.md` stale paths: Promote item at HUMAN_ACCEPTANCE (spec Open points).
