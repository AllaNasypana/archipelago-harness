---
artifact_type: implementation_plan
story: US-00-34-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-12T11:05:00Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-00/US-00-34-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-34-web/context.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-34-web/spec.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-34-web/spec-review.md, version: 1 }
---

# US-00-34-web — Implementation plan

## Approach

A type-only move (D-04-44, D-05-01 item 6). `ProjectOption` is added to `src/types/project.ts`
after `ProjectFilterOption`; the two local declarations are deleted; the nine files of spec →
Files import it from `@/types/project`. No re-export, no alias to `CreatedProject`, no runtime
change, so the simplest proof is `typecheck` plus two greps (spec → Verification). Code was read at
base 4cc6d28: `grep -rnE "ProjectOption\b" apps/web/src` gives exactly the nine files, no spec.

## Changes

Order: types → utils → hooks → components (web-patterns §8). Import order inside a file: keep the
existing order, `@/…` imports before relative ones (as `types.ts` files already do).

| #   | File (modify, under `apps/web/src/`)                   | What and why                                                                                                                                                                                | AC       |
| --- | ------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| 1   | `types/project.ts`                                     | add after `ProjectFilterOption`: `/** A Project a form offers to pick: its id and name. */` + `export type ProjectOption = { id: string; name: string }` (spec → Files)                    | AC-1     |
| 2   | `features/goals/types.ts`                              | delete declaration (line 29) and its comment; add `import type { ProjectOption } from '@/types/project'` after the `@/types/goal` import; `CreateGoalOrigin` keeps using it                  | AC-1, -2 |
| 3   | `features/contributions/types.ts`                      | delete declaration (line 27) and its comment; add `import type { ProjectOption } from '@/types/project'` after the `@/types/paged-list` import; used by two `projects` fields               | AC-1, -2 |
| 4   | `features/goals/utils/require-active-projects.ts`      | `ProjectOption` import from `@/types/project` instead of `../types` (the `../types` line goes if it held only that)                                                                         | AC-2     |
| 5   | `features/goals/utils/create-goal-origin.ts`           | `CreateGoalOrigin` stays from `../types`; `ProjectOption` from `@/types/project`                                                                                                            | AC-2     |
| 6   | `features/goals/hooks/use-create-goal-form.ts`         | remove `ProjectOption` from the multi-line `../types` import (line 24); import it from `@/types/project`                                                                                    | AC-2     |
| 7   | `features/goals/components/goal-fields/index.tsx`      | `CreateGoalField`, `CreateGoalFormInput` stay from `../../types`; `ProjectOption` from `@/types/project`                                                                                     | AC-2     |
| 8   | `features/goals/components/create-goal-form/index.tsx` | `ProjectOption` import from `@/types/project` instead of `../../types`                                                                                                                      | AC-2     |
| 9   | `features/contributions/utils/offered-projects.ts`     | `FilterProject`, `GoalOption` stay from `../types`; `ProjectOption` from `@/types/project`                                                                                                  | AC-2     |

No file is created or deleted; no generated file is touched. Feature `index.ts` / `server.ts` are
not changed (they do not export the type). Run `prettier --write` on the nine files only, then
`pnpm --filter @archipelago/web lint` and read warnings for them.

## Impact

- Existing tests: none names `ProjectOption`; none changes, nothing to mark `update`, no setup
  change. `git diff --stat` must show no `*.spec.ts(x)`.
- Unchanged: the `ProjectFilterOption` re-exports in both `types.ts` (out of scope, spec), the
  Create Goal form and the Add / Edit Contribution dialogs (markup, strings, behaviour; NFR-005).
- Spec-review F1 (non-blocking): the spec's remark that `story.md` Notes omit
  `use-create-goal-form.ts` is stale (story v2 lists it); no effect on this plan.
- Risk: a circular import is impossible (`@/types/project` imports nothing).

## Patterns

| §                | Topic                                                                                                                                         | How the plan follows it (Changes #)                                                  |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| 08 Shared code   | a type used by two features lives in `src/types/`, not before                                                                                 | the one declaration sits in `types/project.ts`: #1; both local copies removed: #2, #3 |
| 08 File roles    | `types.ts` stays type-only; `src/types/` holds a shared type; no import past a feature's `index.ts` (users are inside their own features)    | #1–#3; imports of `@/types/project` are not a feature deep import: #4–#9             |
| 12 Tests         | logic tests only; a type move has no runtime, so no new test (context R5)                                                                    | Verification below, no test file                                                     |
| Web code principles | no speculative abstraction: no alias to `CreatedProject`, no derived `ProjectFilterOption` (R2); no re-export (AC-2)                       | #1, #2, #3                                                                           |

## Migration

None (no Prisma, no `bff` change).

## Decisions

No library, Next.js API, file convention or config flag is used, so no Next.js guide applies. No
ADR needed: the placement is fixed by D-04-44 and pattern 08.

## AC → test matrix

No test file is written or changed (context R5, spec → Verification). TEST_FIRST records the
checks below in `tests.md`; they hold before the change only in the sense that AC-1 and AC-2
greps fail now (two declarations, local imports).

| AC   | Test level                | Test file | Cases                                                                                                                                                                                                     |
| ---- | ------------------------- | --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC-1 | check (grep + typecheck)  | none      | `grep -rnE "type ProjectOption\b" apps/web/src` → exactly one line, in `types/project.ts`; `typecheck` passes                                                                                             |
| AC-2 | check (grep)              | none      | `grep -rn "ProjectOption\b" apps/web/src`: every `import` line names `'@/types/project'`; no `export type { ProjectOption`; no hit in `features/*/index.ts` or `server.ts`                                 |
| AC-3 | existing suites + build   | none      | all existing web specs pass unchanged; `git diff --stat` has no `*.spec.ts(x)`; `lint` has no warning for the nine files; `typecheck`, `test`, `build` pass                                               |

No manual check: nothing visible changes (context R6).

## Checks

Baseline plus, in order:

- `pnpm --filter @archipelago/web prisma:generate`
- `pnpm turbo run lint typecheck test build --filter=@archipelago/web`
- the AC-1 and AC-2 greps above; `git diff --stat | grep -E "\.spec\.tsx?"` prints nothing
- `pnpm format:check`, `node scripts/pattern-check.mjs --width`
