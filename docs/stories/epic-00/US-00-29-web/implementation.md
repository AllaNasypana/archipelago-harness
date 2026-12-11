---
artifact_type: implementation_report
story: US-00-29-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-11T18:00:00Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-00/US-00-29-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-29-web/context.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-29-web/spec.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-29-web/plan.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-29-web/tests.md, version: 1 }
---

# US-00-29-web — Implementation

## Changes

Paths under `apps/web/src/`.

| File                                        | Change                                                                                                                       | AC      |
| ------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- | ------- |
| `features/auth/components/*` (54 files)     | `git mv` into the 20 folders of spec → Move table: 20 mains to `<n>/index.tsx`, 18 specs to `index.spec.tsx`, 12 parts and 4 part specs flat beside their owner | AC-1, 4 |
| the same files                              | Import-only edits: `../hooks\|utils\|requests\|…` → `../../…` (imports and `vi.mock`), spec self-import → `./index`, sibling folders `./x` → `../x`; part imports and `vi.mock('./part')` text unchanged | AC-3    |
| `components/component-folders.spec.ts`      | Written at TEST_FIRST: root `features/auth/components` guarded (AC-2); unchanged here                                          | AC-2    |

Nothing outside `features/auth/components` changed: `index.ts`, `server.ts`, `app/`, goals and projects specs keep their import text (AC-4). The move was scripted (rename + regex), the graph checked against the spec's list: the only `../<folder>` imports are the 12 the spec names.

## Deviations from the plan

None.

## Green run

| Command                                                                                | Result                                               |
| -------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| `pnpm turbo run lint typecheck test build --filter=@archipelago/web`                   | exit 0, 6/6 tasks; 560 files, 9815 tests passed, 0 failed |
| `pnpm exec prettier --check` (auth/components, guard spec)                             | pass                                                 |
| `node scripts/pattern-check.mjs --width`                                               | 0 lines to rewrap                                    |
| `ls features/auth/components`                                                          | 20 directories, no file                              |
| `git diff -M --stat 3bd01bc -- apps`                                                   | 55 files: 54 renames + the guard spec                |

Lint: 3 warnings, all pre-existing in files the story does not touch
(`components/ui/priority-field`, `goals/components/edit-goal.spec.tsx`,
`projects/components/edit-project.spec.tsx`); none in a moved file.

## Test repairs

None. Moved specs changed only import paths and relative mock ids (AC-3), cases and expectations
untouched. Four comment lines in moved files (`account-email.tsx`, `register-form/index.spec.tsx`,
`sign-in-form/index.spec.tsx` x2) were over 100 columns; rewrapped, same words, so the width
check passes.

## Notes for review

- `pattern-check.mjs` (no flag) prints 26 §8/§9 lines on moved files (a component `index.tsx`
  "declares only its component: move to the file its role names"; one repeated class set in
  `sign-in-form` and `register-form`). They concern code the story only relocates, not lines it
  adds; `index.tsx` is the main component file by D-04-35, and the class set is untouched code.
  Left as is (stage-contract: unchanged rule-breaking code is not fixed).
- Read the diff with rename detection (`git diff -M`). No manual check (C2).
