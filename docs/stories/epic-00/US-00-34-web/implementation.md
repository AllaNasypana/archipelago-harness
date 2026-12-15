---
artifact_type: implementation_report
story: US-00-34-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-12T11:06:15Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-00/US-00-34-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-34-web/context.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-34-web/spec.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-34-web/plan.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-34-web/tests.md, version: 1 }
feedback:
  - { at: 2026-12-12T11:05:11Z, from: REVIEW, key: implementation_issues }
---

# US-00-34-web — Implementation report

## Feedback addressed

| Finding | Change                                                                                                   |
| ------- | -------------------------------------------------------------------------------------------------------- |
| F1      | `create-goal-form/index.tsx`: `@/types/project` import moved directly after the `@/types/goal` import    |
| F2      | `create-goal-origin.ts`: `@/types/project` import moved directly after the `@/features/i18n` import      |
| F3      | non-blocking; comment wording is fixed by spec → Files, kept                                             |

The other seven files were re-checked: every `@/…` import already precedes the relative ones.

## Changes (under `apps/web/src/`)

| File                                                   | Change                                                                                  | AC       |
| ------------------------------------------------------ | --------------------------------------------------------------------------------------- | -------- |
| `types/project.ts`                                     | added `ProjectOption` after `ProjectFilterOption`, one-line `/** */`                    | AC-1     |
| `features/goals/types.ts`                              | removed the declaration; `import type` from `@/types/project` for `CreateGoalOrigin`    | AC-1, -2 |
| `features/contributions/types.ts`                      | removed the declaration; `import type` from `@/types/project` for the two `projects`    | AC-1, -2 |
| `features/goals/utils/require-active-projects.ts`      | import from `@/types/project`                                                           | AC-2     |
| `features/goals/utils/create-goal-origin.ts`           | split import: `CreateGoalOrigin` from `../types`, `ProjectOption` from `@/types/project` | AC-2   |
| `features/goals/hooks/use-create-goal-form.ts`         | dropped from the `../types` import; imported from `@/types/project`                     | AC-2     |
| `features/goals/components/goal-fields/index.tsx`      | split import as above                                                                   | AC-2     |
| `features/goals/components/create-goal-form/index.tsx` | import from `@/types/project`                                                           | AC-2     |
| `features/contributions/utils/offered-projects.ts`     | split import as above                                                                   | AC-2     |

No re-export, no spec file, no feature `index.ts` / `server.ts` touched.

## Deviations from the plan

None.

## Green run

| Command                                                                                | Result                                              |
| -------------------------------------------------------------------------------------- | --------------------------------------------------- |
| `pnpm turbo run lint typecheck test --filter=@archipelago/web` (after the F1/F2 fix)   | exit 0; 5/5 tasks; 560 files, 9818 passed, 0 failed; same 3 lint warnings in untouched files |
| `pnpm --filter @archipelago/web prisma:generate`                                       | exit 0                                              |
| `pnpm turbo run lint typecheck test build --filter=@archipelago/web`                   | exit 0; 6/6 tasks; test: 560 files, 9818 passed, 0 failed |
| `pnpm turbo run lint --filter=@archipelago/web --force`                                | exit 0; 3 warnings, all in untouched files (priority-field, edit-goal.spec, edit-project.spec); none in the nine changed files |
| `pnpm format:check`                                                                    | pass                                                |
| `node scripts/pattern-check.mjs --width`                                               | nothing found; 0 comment lines to rewrap            |
| `grep -rnE "type ProjectOption\b" apps/web/src` (AC-1)                                 | one line, `types/project.ts:8`                      |
| `grep -rn "ProjectOption\b" apps/web/src \| grep import` without `@/types/project` (AC-2) | prints nothing                                   |
| `git diff --stat \| grep spec` (AC-3)                                                  | prints nothing                                      |

## Test repairs

None.

## Notes for review

- Prettier collapsed the multi-line `../types` import in `use-create-goal-form.ts` once
  `ProjectOption` left it (8-line diff there).
- Pattern self-check: no new class set, no type outside `types.ts`, no import past a feature's
  `index.ts`.
