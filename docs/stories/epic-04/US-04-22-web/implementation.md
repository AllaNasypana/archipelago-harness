---
artifact_type: implementation_report
story: US-04-22-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-11T13:28:00Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-04/US-04-22-web/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-22-web/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-22-web/spec.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-22-web/plan.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-22-web/tests.md, version: 1 }
---

# US-04-22-web — Implementation

Paths under `apps/web/src/`. `C/` = `features/contributions/components/`.

## Changes

| File                                                                                                                | Change                                                                                                           | AC      |
| ------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- | ------- |
| `C/*` (49 `.tsx`, 45 specs)                                                                                         | moved into the 20 folders of spec Move table (main `index.tsx`, spec `index.spec.tsx`, parts flat); imports only | AC-1, 3 |
| `C/*-context.ts` (4)                                                                                                | unchanged, flat                                                                                                  | AC-1    |
| `C/**` `vi.mock` strings                                                                                            | `../utils/…`, `../hooks/…` → `../../…`; `./add-contribution-trigger` → `../add-contribution-trigger`             | AC-3    |
| `test/{contribution-form,edit-contribution,delete-contribution,goal-contribution,restore-contribution}-harness.tsx` | import paths of parts only                                                                                       | AC-3    |
| `features/contributions/hooks/use-contribution-form-saved.spec.tsx`                                                 | `add-contribution-dialog` path                                                                                   | AC-3    |
| `lib/utils/is-date-shape.ts`                                                                                        | stub replaced by the helper moved from `features/contributions/utils/` (content unchanged)                       | AC-4    |
| `lib/api/get-today.ts`, `get-week-of.ts`, `get-goal.ts`                                                             | private `DATE_SHAPE`, `isDate`, `ISO_DATE` removed; call `isDateShape`                                           | AC-4    |
| `features/contributions/requests/get-week-of-date.ts`, `app/api/weeks/of/route.ts`                                  | import line only                                                                                                 | AC-4    |
| `features/contributions/server.ts`                                                                                  | `isDateShape` export line deleted                                                                                | AC-4    |

`component-folders.spec.ts` and `lib/utils/is-date-shape.spec.ts` are TEST_FIRST's, untouched.
`features/contributions/index.ts`: `git diff` empty.

## Deviations from the plan

- Moves were plain `mv` (no `git mv`): the stage may not write the Git index. The moved files show
  as deleted + untracked until the orchestrator stages them; `git diff -M` then shows renames.
  Mains imported inside the own folder (specs of the main and extra specs) use `./index`.

## Green run

Run in the repository root.

| Command                                                                                                                   | Result                                                                                   |
| ------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| `pnpm --filter @archipelago/web lint`                                                                                     | exit 0; 3 warnings, none in a changed file (pre-existing)                                |
| `pnpm --filter @archipelago/web typecheck`                                                                                | exit 0                                                                                   |
| `pnpm --filter @archipelago/web test`                                                                                     | exit 0; 558 files, 9737 tests passed, 0 failed                                           |
| `pnpm --filter @archipelago/web build`                                                                                    | exit 0                                                                                   |
| `pnpm format:check`                                                                                                       | exit 0                                                                                   |
| `grep -rnE 'DATE_SHAPE\|ISO_DATE\|d\{4\}-' apps/web/src`                                                                  | only `lib/utils/is-date-shape.ts` (lines 1, 5)                                           |
| `grep -n isDateShape features/contributions/server.ts`                                                                    | no output                                                                                |
| `git diff --stat -- features/contributions/index.ts`                                                                      | empty                                                                                    |
| stale `vi.mock` scan (script: every relative `vi.mock` path in `features/contributions/**/*.spec.tsx` resolves to a file) | 0 stale                                                                                  |
| layout: `ls C`                                                                                                            | 20 folders + 4 `*-context.ts`; 49 `.tsx`, 45 specs; no nested sub-folder; no flat `.tsx` |

Not run: `test:int`, `test:e2e` (not needed, no behaviour change).

## Test repairs

None. 94 spec/component files moved with imports and `vi.mock` strings changed only; no expectation,
case or count changed.

## Notes for review

- `node scripts/pattern-check.mjs` prints 29 lines on the moved files, all artifacts of the move,
  not new code: the 20 §8 lines are the 20 `index.tsx` mains (the tool reads the file name, not
  the folder, as the role; the components are unchanged and the layout is the one D-04-35 and
  spec Design require); the 9 §9 lines are class sets unchanged since before the story (git
  sees them as added because the path changed). Fixing them would change component code beyond
  import lines (spec Out of scope).
- The 4 pre-existing lint warnings sit in `priority-field`, `edit-goal.spec`, `edit-project.spec`;
  untouched.
- Diff is a mass rename (story Notes size exception): read it with `git diff -M --stat` after
  staging.
