---
artifact_type: test_report
story: US-00-34-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-12T11:02:00Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-00/US-00-34-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-34-web/spec.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-34-web/plan.md, version: 1 }
---

# US-00-34-web — Test report

A type-only move: the plan's matrix (AC → test matrix) writes no test file and changes no
existing one (context R5). The checks are commands, recorded here. No manual check: nothing
visible changes (plan, R6).

## Tests

| AC   | Test file | Test name / check                                                                                                                                    | Level                |
| ---- | --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------- |
| AC-1 | none      | `grep -rnE "type ProjectOption\b" apps/web/src` prints exactly one line, in `types/project.ts`; `typecheck` passes                                   | check (grep, tsc)    |
| AC-2 | none      | `grep -rn "ProjectOption\b" apps/web/src`: every `import` line names `'@/types/project'`; no `export type { ProjectOption`; no hit in `index.ts`/`server.ts` | check (grep)         |
| AC-3 | existing  | all existing web specs pass unchanged; `git diff --stat \| grep -E "\.spec\.tsx?"` prints nothing; `lint` no warning for the nine files; `test`, `build` pass | existing suites      |

## Stubs

None.

## Red run

Commands run at base 4cc6d28 (before any production change):

- AC-1 grep: exit 0, prints two lines (`features/goals/types.ts:29`,
  `features/contributions/types.ts:27`) and none in `types/project.ts` → expected one line in
  `types/project.ts`. Fails for the right reason (two local declarations).
- AC-2 grep (lines naming `ProjectOption` but not `@/types/project`): prints 17 lines, among them
  five local `import type { ... } from '../types'` / `'../../types'` lines in the user files
  → expected none. Fails for the right reason.
- AC-3: no new behavior to fail; it is the regression guard, run by IMPLEMENTATION and REVIEW
  (`pnpm turbo run lint typecheck test build --filter=@archipelago/web`). No spec names
  `ProjectOption` today (grep over `*.spec.ts(x)` prints nothing).

## Green on entry

Not a re-entry. AC-3 is green on entry by design (behavior unchanged); it must stay green.

## Test file hashes

| Test file | SHA-256 |
| --------- | ------- |
| none      | none    |
