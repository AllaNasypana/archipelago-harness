---
artifact_type: implementation_report
story: US-04-08-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-10T20:10:00Z
produced_by: nest-implementor
inputs:
  - { path: docs/stories/epic-04/US-04-08-api/story.md, version: 3 }
  - { path: docs/stories/epic-04/US-04-08-api/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-08-api/spec.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-08-api/plan.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-08-api/tests.md, version: 1 }
---

# US-04-08-api — Implementation

## Changes

Paths relative to the repository root.

| File                                                                                  | Change                                                                                                                                              | AC      |
| ------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- | ------- |
| `apps/api/src/modules/contributions/application/delete-contribution.ts`               | stub replaced: load, `assertWorkspaceResource`, gate (`date: null`, stored week, `existing`), conditional delete, re-read: gone `404`, present `stale_write` | 1-4     |
| `apps/api/src/modules/contributions/infrastructure/prisma-contribution-repository.ts` | `delete`: raw `DELETE ... WHERE id, workspace_id, date RETURNING id`; `true` when one row                                                           | 1, 3, 4 |
| `apps/api/src/modules/contributions/contributions.module.ts`                          | `provide(DeleteContribution, ...)` beside `UpdateContribution`                                                                                      | 1-4     |
| `apps/api/src/modules/contributions/presentation/contributions.controller.ts`         | `DELETE :id`, `@HttpCode(204)`, `deleteContribution`, `ApiError` responses; existing `toApiError`                                                   | 1-4     |
| `packages/api-client/openapi.json`, `src/generated/{index,types.gen}.ts`              | regenerated with `pnpm --filter @archipelago/api openapi:generate`; only `deleteContribution` added                                                 | contract |

`contribution-repository.ts` (port `delete`) and the stubs' signatures were already final from TEST_FIRST.

## Deviations from the plan

None.

## Green run

| Command                                                  | Exit | Result                                    |
| -------------------------------------------------------- | ---- | ----------------------------------------- |
| `pnpm --filter @archipelago/api test` (in `apps/api`)    | 0    | 126 files, 2865 tests passed              |
| `pnpm test:int` (DB up)                                  | 0    | 71 files, 701 passed                      |
| `pnpm test:e2e` (before regenerate)                      | 1    | 1 failure: openapi drift check, expected  |
| `pnpm openapi:generate`, then `test:e2e`                 | 0    | 41 files, 950 passed                      |
| `lint` (oxlint type-aware), `typecheck`                  | 0    | no warnings; api and api-client typecheck clean |
| `prettier --check` on contributions, `test/`, api-client | 0    | clean                                     |

`pnpm build` not run separately (`openapi:generate` runs `nest build`, exit 0).

## Test repairs

None.

## Notes for review

- `prettier --write` was run on `src/modules/contributions`; `git status` shows no file changed beyond the story's.
- `stale_write` over HTTP is covered by the race int test plus the existing mapping, as `tests.md` states.
- No migration, no new error, no new log line, no outbox.
