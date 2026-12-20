---
artifact_type: implementation_report
story: US-06-26-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-20T21:19:36Z
produced_by: nest-implementor
inputs:
  - { path: docs/stories/epic-06/US-06-26-api/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-26-api/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-26-api/plan.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-26-api/tests.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-25-api/spec.md, version: 2 }
---

# US-06-26-api — Implementation

## Changes

| File | Change | AC |
| ---- | ------ | -- |
| `apps/api/src/modules/focus/domain/weekly-plan.ts` | `MAX_FOCUS_GOALS` 5 → 100, comment | AC-1, AC-2, AC-4 |
| `apps/api/src/modules/goals/application/goal-repository.ts`, `infrastructure/prisma-goal-repository.ts` | stubs filled: `findRefsByIds` (one `ANY(uuid[])` read, no lock), `findManyForShare` (`ORDER BY id FOR SHARE`) | AC-3, AC-4 |
| `apps/api/src/modules/projects/application/project-repository.ts`, `infrastructure/prisma-project-repository.ts` | `findManyForShare` (`ORDER BY id FOR SHARE`) | AC-3 |
| `apps/api/src/modules/projects/application/project-references.ts` | `lockOfChildren`: one repository call, missing → plain `Error`, foreign → 403; `[]` reads nothing | AC-3 |
| `apps/api/src/modules/goals/application/goal-references.ts` | `refsOf` (one read, 404/403 in request order); `lockForPlan` uses `lockOfChildren` then `findManyForShare` | AC-3, AC-4 |
| `apps/api/src/modules/focus/application/{confirm-first-plan,save-plan-changes,get-expected-attention}.ts` | the `refOf` loop became one `refsOf`, same place | AC-3, AC-4 |
| `packages/api-client/openapi.json` (+ ignored `src/generated`) | regenerated with `openapi:generate`: three `maxItems: 100` | AC-5 |
| `docs/architecture/module-map.md` | `focus`, `goals`, `projects` rows: `refsOf`, `lockOfChildren`, 1–100 Goals | AC-3, AC-4 |

DTO files are unchanged: they read the constant. The vectors (`packages/shared/.../weekly-plan.ts`, AC-6) were written by TEST_FIRST and pass.

## Deviations from the plan

None.

## Green run

- `pnpm turbo run lint typecheck test --filter=@archipelago/api`: exit 0, 166 files, 3745 tests passed.
- `pnpm turbo run lint typecheck test --filter=@archipelago/shared --filter=@archipelago/web`: exit 0, web 740 files, 13807 tests passed (plan-form test still green).
- `pnpm --filter @archipelago/api test:int` (whole): exit 0, 101 files, 1068 passed.
- `pnpm --filter @archipelago/api test:e2e` (whole): exit 0, 58 files, 1381 passed.
- `openapi:generate` run; the drift check in `openapi.e2e-spec.ts` passes.
- `node scripts/pattern-check.mjs --gate`: nothing found; prettier `--check` on changed files: clean.

## Test repairs

None.

## Notes for review

- `refsOf` throws the first failing Goal in request order via `assertWorkspaceResource`, before any lock; `lockForPlan` order stays Projects then Goals, ascending ID (sorted by the database under `FOR SHARE`).
- Flake, not from this story: `expected-attention.spec.ts` "every list of 5 Goals" takes about 4.5 s alone against the 5 s default timeout and timed out once when api, web and shared tests ran in parallel under Turborepo (passes alone and on rerun). The file and `expected-attention.ts` are untouched.
