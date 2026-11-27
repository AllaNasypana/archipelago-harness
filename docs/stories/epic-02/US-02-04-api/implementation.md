---
artifact_type: implementation_report
story: US-02-04-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-11-27T11:02:38Z
produced_by: nest-implementor
inputs:
  - { path: docs/stories/epic-02/US-02-04-api/story.md, version: 2 }
  - { path: docs/stories/epic-02/US-02-04-api/spec.md, version: 1 }
  - { path: docs/stories/epic-02/US-02-04-api/plan.md, version: 1 }
  - { path: docs/stories/epic-02/US-02-04-api/tests.md, version: 1 }
---

# US-02-04-api — Implementation

## Changes

Paths under `apps/api/src/modules/projects/` unless noted.

| File                                                 | Change                                                                                                                                                                                   | AC       |
| ---------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| `application/update-project.ts`                      | stub replaced: UoW, `CallerWorkspace`, `findById` + `assertWorkspaceResource`, conditional `update`; on `null` re-read: Archived → `ProjectArchivedError`, else `ProjectStaleWriteError` | AC-1…5   |
| `infrastructure/prisma-project-repository.ts`        | `update`: `updateMany` where `id, version, archivedAt: null`, `version` increment; count 0 → `null`; P2002 → `ProjectNameTakenError`; `findUniqueOrThrow` for the view                   | AC-1…4   |
| `presentation/update-project.request.dto.ts`         | `version`: `@IsInt @Min(1) @Max(2147483647)` + Swagger                                                                                                                                   | AC-2, 3  |
| `presentation/projects.controller.ts`                | `PATCH :id` (`updateProject`); 404/403 as `get`; 409 `project_name_taken` (+fieldErrors), `project_archived`, `stale_write`                                                              | AC-1…5   |
| `projects.module.ts`                                 | provides `UpdateProject`                                                                                                                                                                 | AC-1     |
| `packages/api-client/{openapi.json,src/generated/*}` | regenerated with `openapi:generate`                                                                                                                                                      | contract |

Domain errors, `ProjectChange`, the port method and test support were already in place from TEST_FIRST.

## Deviations from the plan

None.

## Green run

| Command (in `apps/api`)                           | Exit | Result                |
| ------------------------------------------------- | ---- | --------------------- |
| `pnpm lint` / `pnpm typecheck`                    | 0    | clean                 |
| `pnpm test`                                       | 0    | 80 files, 1493 passed |
| `pnpm test:int`                                   | 0    | 35 files, 361 passed  |
| `pnpm test:e2e`                                   | 0    | 23 files, 416 passed  |
| `pnpm --filter @archipelago/api-client typecheck` | 0    | clean                 |

First `test:int` run had 1 failure that I did not capture and could not reproduce in two later full runs (flaky; `test:e2e` first failed only on the OpenAPI drift check, fixed by regenerating the client).

## Test repairs

None.

## Notes for review

- `update` runs `updateMany` then `findUniqueOrThrow` in the same `tx` (plan Decisions); the extra read is accepted.
- A stale `version` with a taken Name returns `null` (no row written, no unique check), so `stale_write` wins (R6).
- Prettier applied to the changed source files only.
