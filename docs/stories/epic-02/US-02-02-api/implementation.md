---
artifact_type: implementation_report
story: US-02-02-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-11-26T19:25:00Z
produced_by: nest-implementor
inputs:
  - { path: docs/stories/epic-02/US-02-02-api/story.md, version: 2 }
  - { path: docs/stories/epic-02/US-02-02-api/context.md, version: 1 }
  - { path: docs/stories/epic-02/US-02-02-api/spec.md, version: 2 }
  - { path: docs/stories/epic-02/US-02-02-api/plan.md, version: 2 }
  - { path: docs/stories/epic-02/US-02-02-api/tests.md, version: 1 }
---

# US-02-02-api — Implementation

## Changes

Paths under `apps/api/`.

| File                                                                     | Change                                                                                 | AC           |
| ------------------------------------------------------------------------ | -------------------------------------------------------------------------------------- | ------------ |
| `src/common/cursor.ts`                                                   | stub replaced: canonical unpadded base64url JSON-array codec                           | AC-5, AC-6   |
| `src/common/page.ts`                                                     | `pageOf()` OpenAPI page-schema factory added                                           | AC-1, AC-5   |
| `src/modules/projects/application/project-cursor.ts`                     | stub replaced: `[1\|2\|3, name without \p{Cc}, UUID]` format/parse                     | AC-5, AC-6   |
| `src/modules/projects/application/list-projects.ts`                      | stub replaced: one UoW, `take = limit + 1`, cursor of last kept                        | AC-1, 4, 5   |
| `src/modules/projects/infrastructure/prisma-project-row.ts`              | new shared row to `ProjectView` mapper                                                 | AC-1, AC-2   |
| `src/modules/projects/infrastructure/prisma-project-repository.ts`       | `create` uses the mapper; `list` as collated keyset `$queryRaw`, bound parameters only | AC-1 to AC-5 |
| `src/modules/projects/presentation/project-cursor.validator.ts`          | new `IsProjectCursor` (`invalid_cursor`)                                               | AC-6         |
| `src/modules/projects/presentation/list-projects.query.dto.ts`           | stub replaced: `status`, `limit` (digits-only transform), `cursor` rules + Swagger     | AC-2, AC-6   |
| `src/modules/projects/presentation/project-page.response.dto.ts`         | new `ProjectPageResponseDto`                                                           | AC-1, AC-5   |
| `src/modules/projects/presentation/projects.controller.ts`               | `GET /projects` (`listProjects`), defaults `active` / 100                              | AC-1 to AC-7 |
| `src/modules/projects/projects.module.ts`                                | `provide(ListProjects, ...)`                                                           | AC-1         |
| `packages/api-client/openapi.json`, `src/generated/{index,types.gen}.ts` | regenerated with `openapi:generate`                                                    | contract     |

`domain/project-status-filter.ts` and the port method were final from TEST_FIRST. No stub is left.

## Deviations from the plan

None. (`prisma-project-row.ts` is plan item 7; the SQL follows the spec's expanded OR keyset.)

## Green run

All exit 0, env: local Postgres via `pnpm db:up`.

- `pnpm --filter @archipelago/api test`: 75 files, 1399 passed, 0 failed.
- `pnpm --filter @archipelago/api test:int`: 31 files, 328 passed.
- `pnpm --filter @archipelago/api openapi:generate`, then `test:e2e`: 21 files, 373 passed (incl. `projects-list.e2e-spec.ts` and the OpenAPI drift test).
- `pnpm --filter @archipelago/api lint`, `typecheck`; `pnpm --filter @archipelago/api-client typecheck`; `pnpm format:check`: clean.
- Not run: `pnpm build`, web checks (no web change).

## Test repairs

None. SHA-256 prefixes of the story's test files match `tests.md`.

## Notes for review

- Read the SQL in `list`: `workspace_id` filter, bound parameters (`Prisma.sql`), no `OFFSET`, collation on `ORDER BY` and on each keyset name comparison, `::smallint`/`::uuid` casts.
- The cursor is validated in the DTO (400) and parsed again in the controller (pure, cheap) to keep the DTO field a string for OpenAPI.
- `bigint`/`numeric` risk: `priority` and `version` are passed through `Number()` in the raw mapper.
- Promotion of ADR-013/018 into patterns and the ADR-018 wording fix stay for HUMAN_ACCEPTANCE (spec Open points).
