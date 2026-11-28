---
artifact_type: implementation_report
story: US-02-05-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-11-27T19:52:06Z
produced_by: nest-implementor
inputs:
  - { path: docs/stories/epic-02/US-02-05-api/story.md, version: 2 }
  - { path: docs/stories/epic-02/US-02-05-api/context.md, version: 1 }
  - { path: docs/stories/epic-02/US-02-05-api/spec.md, version: 1 }
  - { path: docs/stories/epic-02/US-02-05-api/plan.md, version: 1 }
  - { path: docs/stories/epic-02/US-02-05-api/tests.md, version: 1 }
---

# US-02-05-api — Implementation

## Changes

Paths under `apps/api/src/modules/projects/` unless noted.

| File | Change | AC |
| --- | --- | --- |
| `application/archive-project.ts` | stub replaced: load, `assertWorkspaceResource`, `archive(id, clock.now(), tx)`, re-read on `null` | 1, 3, 5 |
| `application/restore-project.ts` | stub replaced, same shape, no Clock | 2, 3, 5 |
| `infrastructure/prisma-project-repository.ts` | `archive`/`restore` via one private `setArchivedAt` (`updateMany` guarded by `archivedAt` null / not null, `version` +1, `null` on zero rows); `PROJECT_SELECT` const shared by create/findById/update/new writes | 1-3 |
| `projects.module.ts` | `Clock` provider, `ArchiveProject`, `RestoreProject` | 1, 2 |
| `presentation/projects.controller.ts` | `POST :id/archive`, `POST :id/restore`, 200, operationIds, 400/401/403/404, no 409; 403/404 mapping as in `get` | 1, 2, 3, 5 |
| `packages/api-client/openapi.json`, `src/generated/*` | regenerated with `openapi:generate` | 1, 2 |

## Deviations from the plan

None. (`application/project-repository.ts` and the test-module stubs were already done by TEST_FIRST.)

## Green run

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm --filter @archipelago/api typecheck` | 0 | clean |
| `pnpm --filter @archipelago/api lint` | 0 | clean |
| `pnpm --filter @archipelago/api test` | 0 | 82 files, 1505 passed |
| `pnpm --filter @archipelago/api test:int` | 0 | 37 files, 375 passed |
| `pnpm --filter @archipelago/api test:e2e` | 0 | 25 files, 438 passed (incl. OpenAPI drift) |
| `pnpm --filter @archipelago/api-client typecheck` | 0 | clean |
| `pnpm exec prettier --check` (projects module, openapi.json) | 0 | clean |

Not run: `pnpm build`, `pnpm format:check` over the repository.

## Test repairs

None.

## Notes for review

- `found!.project` in the re-read fallback follows `GetProject`; `assertWorkspaceResource` is not a TS assertion function.
- The write is a single guarded `updateMany`; concurrent opposite requests resolve by the re-read (C3), no retry, no 409.
- No schema or migration change.
