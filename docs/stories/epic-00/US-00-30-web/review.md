---
artifact_type: review
story: US-00-30-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-11T17:48:43Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-00/US-00-30-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-30-web/context.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-30-web/spec.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-30-web/plan.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-30-web/tests.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-30-web/implementation.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-27-web/spec.md, version: 1 }
verdict: PASS
---

# US-00-30-web — Review

## Verdict

PASS. All checks pass and every AC is covered. The diff is 51 pure renames into the 14 folders
of spec → Move table, plus the guard edit. Only import and `vi.mock` paths change, and three
doc comments are rewrapped to the print width.

## Checks

| Command                                                                 | Exit | Result                                                                                        |
| ----------------------------------------------------------------------- | ---- | --------------------------------------------------------------------------------------------- |
| `pnpm db:up`                                                            | 0    | postgres, mailpit healthy                                                                     |
| `pnpm --filter @archipelago/api prisma:generate`                        | 0    | generated                                                                                     |
| `pnpm --filter @archipelago/web prisma:generate`                        | 0    | generated                                                                                     |
| `pnpm format:check`                                                     | 0    | all files use Prettier style                                                                  |
| `pnpm turbo run lint typecheck test build`                              | 0    | 12/12 tasks (11 cached). web 560 files / 9816 tests, api 126 / 2865. Lint: 3 warnings (F2)    |
| `pnpm --filter @archipelago/web test:int`                               | 0    | 18 files / 319 tests                                                                          |
| `node scripts/pattern-check.mjs 9337cdd`                                | 1    | 19 lines (15 §8, 4 §9), 0 width lines. All are false positives of a pure move (F1)            |
| `git diff -M --stat 9337cdd -- apps packages infra .github`             | —    | 52 files: 51 renames + `component-folders.spec.ts`. No untracked file under `apps`/`packages` |
| `find …/projects/components -maxdepth 1 -type f`; `-mindepth 2 -type d` | —    | nothing; nothing. `ls` shows 14 entries                                                       |
| SHA-256 of the 26 test files vs `tests.md`                              | —    | all 26 match                                                                                  |

## AC coverage

| AC   | Test                                                                                                                                                                                                                                                 | Passing |
| ---- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- |
| AC-1 | `component-folders.spec.ts` `src/features/projects/components has no flat .tsx file`. Also: 14 folders and no sub-folder (`find`), 51 renames match the Move table, typecheck and build resolve every import                                         | yes     |
| AC-2 | `component-folders.spec.ts`: the new root row, plus the existing fixture cases (naming by `src/`-relative path, no descent)                                                                                                                          | yes     |
| AC-3 | The 25 moved specs pass with unchanged expectations. The diff of each spec is only import, `vi.mock` and self-import (`./index`) lines, plus one comment rewrap recorded in `tests.md`. web lint, typecheck, test and build pass with no new warning | yes     |
| AC-4 | `git diff 9337cdd` of `features/projects/index.ts` and `server.ts` is empty. No file outside the feature imports `features/projects/components`. Typecheck and build pass                                                                            | yes     |

## Findings

| #   | Severity     | Part     | File:line                                                                                                            | Finding                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | Fix                                                                                                      |
| --- | ------------ | -------- | -------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| F1  | non-blocking | Patterns | `scripts/pattern-check.mjs`                                                                                          | The tool reports two kinds of false positive. The 15 §8 lines flag every main `index.tsx`, because the tool expects a component named `Index`. Pattern 08 covers this case: the component lives in `index.tsx` (D-04-35, D-04-40). The 4 §9 class sets (`project-details.tsx:44`, `project-table.tsx:40`, `project-table-fallback/index.tsx:21`, `project-table-frame/index.tsx:26,32`) are byte-identical at 9337cdd: in those files only import lines changed, and two of the files are 0-line renames. The tool counts them as added because it diffs without `-M`. US-00-29-web F1 records the same defect | No story change. The harness owner should fix the tool before US-00-31-web (as noted in US-00-29-web F1) |
| F2  | info         | Lint     | `edit-project-gate/edit-project.spec.tsx:39`, `components/ui/priority-field/index.tsx`, `goals/…/edit-goal.spec.tsx` | 3 warnings, all pre-existing. `_project` was at line 36 at base and is now at line 39 only because the comment above it was rewrapped. The line itself is unchanged                                                                                                                                                                                                                                                                                                                                                                                                                                            | None                                                                                                     |

Reviewed with no finding:

- **Boundaries and security:** no runtime code, BFF, session or data access changes.
- **Framework:** no Next.js API is used. The cited `02-project-structure.md` is not re-read here; the plan and spec cite it.
- **Readability:** the three rewrapped doc comments keep their words.
- **Test repairs:** none. The hashes match `tests.md`.
- **Scope:** only the feature's `components/` and the guard change.

## Promote

- **P1:** in `apps/web/docs/patterns/09a-interactive-elements.md:50`, replace
  `features/projects/components/project-table.tsx` with
  `features/projects/components/project-list/project-table.tsx` (spec → Open points). The
  index needs no new entry.
- Module map: no change, because no feature, module or workflow is added. Pattern 08 already
  carries D-04-35, D-04-39 and D-04-40.

## For the human

- Read the diff with rename detection: `git diff -M 9337cdd -- apps`. 21 of the 51 renames have
  no content change. The other 30 change only import or `vi.mock` paths, plus the three comment
  rewraps in `edit-project-gate/index.tsx`, `project-state-actions.tsx` and
  `project-list-create-action/index.tsx`, and one in `edit-project.spec.tsx`.
- Each moved `vi.mock` path changes in the same file as its import, so the mocks still apply.
  The tests confirm this.
- Follow-up (F1): `pattern-check.mjs` still reports false positives on moves. Fix it before
  US-00-31-web (goals), or expect the same report again.
