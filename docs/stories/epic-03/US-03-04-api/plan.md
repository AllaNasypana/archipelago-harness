---
artifact_type: implementation_plan
story: US-03-04-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-03T15:27:59Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-03/US-03-04-api/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-04-api/context.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-04-api/spec.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-04-api/spec-review.md, version: 1 }
---

# US-03-04-api — Implementation plan

## Approach

The Goals list copies the Projects list (pattern 10: `ListProjects`, `project-cursor.ts`, `PrismaProjectRepository.list`) into `goals`. It has four parts: a query DTO, a goals-owned cursor, a `ListGoals` use case that reads `limit + 1` rows in one `UnitOfWork.run`, and a `$queryRaw` keyset query with optional `AND` fragments for view, status, project and priority. Project name and archive state come from one new `ProjectReferences.summariesOf` call per non-empty page. That call is backed by one new `ProjectRepository.findSummaries` query, so `goals` never reads `app.projects` (D-02-02, C1). Items reuse `GoalDetailsResponseDto.from` (D-03-22). Every piece has a precedent. The only shared move is `digitsToNumber` into `src/common/` (D3).

## Changes

Paths are under `apps/api/src/` unless they start with `apps/`, `packages/` or `test/`. Order: domain → application → infrastructure → presentation → wiring → contract.

| # | File | What and why | AC |
| --- | --- | --- | --- |
| 1 | `modules/goals/domain/goal-filters.ts` (create) | `GOAL_VIEWS = ['active','archived','all'] as const`, `type GoalArchiveView`; `GOAL_STATUSES = ['active','completed'] as const`, `type GoalStatus` (F5). The name `GoalArchiveView` avoids a clash with the read model `GoalView`. | 1, 2, 6 |
| 2 | `modules/goals/application/goal-repository.ts` (modify) | `GoalView.status: GoalStatus`. New abstract `list(query: { workspaceId; view: GoalArchiveView; status: GoalStatus \| null; projectId: string \| null; priority: Priority \| null; after: GoalCursor \| null; take: number }, tx): Promise<GoalView[]>`, ordered (priority, name `uk-x-icu`, id). | 1–3 |
| 3 | `modules/goals/application/goal-cursor.ts` (create) | `type GoalCursor = { priority; name; id }`, `formatGoalCursor(item: GoalView): string`, `parseGoalCursor(raw: string): GoalCursor \| null`. Same tuple and checks as `project-cursor.ts`. | 3, 6 |
| 4 | `modules/goals/application/list-goals.ts` (create) | `ListGoals(unitOfWork, callerWorkspace, goals, projectReferences)`, `execute({ userId, view, status, projectId, priority, limit, after }): Promise<Page<GoalDetailsView>>`. In one `run`: `CallerWorkspace.of` → `goals.list` with `take = limit + 1` → slice. Then, only if items exist, one `summariesOf({ projectIds: unique, caller }, tx)` and a merge of `project`. `nextCursor` is built as in `ListProjects`. A rejection propagates unchanged. | 3–5 |
| 5 | `modules/projects/application/project-repository.ts` (modify) | New abstract `findSummaries(ids: string[], workspaceId: string, tx): Promise<{ id; name; archived }[]>`: that Workspace's rows only, no lock. | 4 |
| 6 | `modules/projects/application/project-references.ts` (modify) | New `summariesOf(ref: { projectIds: string[]; caller }, tx): Promise<ReadonlyMap<string, { id; name; archived }>>`. Empty input → empty map, no repository call. A requested ID with no row → plain `Error`. The doc comment gives D1. `contracts/index.ts` already exports the class. | 4 |
| 7 | `modules/projects/infrastructure/prisma-project-repository.ts` (modify) | `findSummaries`: one `$queryRaw` with `workspace_id = $ws::uuid AND id = ANY($ids::uuid[])`, returning `id::text`, `name`, `archived_at IS NOT NULL AS archived`. | 4 |
| 8 | `modules/goals/infrastructure/prisma-goal-repository.ts` (modify) | `list` per spec → `PrismaGoalRepository.list`. The view fragment is as in `PrismaProjectRepository.list`. The `status`, `project_id` and `priority` fragments are `Prisma.empty` when null. The keyset is in expanded-`OR` form with `COLLATE "uk-x-icu"`. Reuses the `GoalRow` columns and `toGoalView`; the select list may become one shared `Prisma.sql` constant with `findById`. | 1–3, 5 |
| 9 | `common/digits-to-number.ts` (create) | `digitsToNumber({ value }: { value: unknown }): unknown`, moved from `list-projects.query.dto.ts` with its comment (D3). | 6 |
| 10 | `modules/projects/presentation/list-projects.query.dto.ts` (modify) | Imports `digitsToNumber` from `common/`; the local copy is removed. Behavior is unchanged. | — |
| 11 | `modules/goals/presentation/goal-cursor.validator.ts` (create) | `IsGoalCursor(): PropertyDecorator`, registered as `invalidCursor`, like `IsProjectCursor`. | 6 |
| 12 | `modules/goals/presentation/list-goals.query.dto.ts` (create) | `ListGoalsQueryDto` per spec → Request DTO. `limit` gets `@IsOptional` (F6). `projectId` uses `@IsUUID()` with no version argument, as `goal-id.param.dto.ts` does. `@ApiPropertyOptional` takes its enums from `GOAL_VIEWS`, `GOAL_STATUSES` and `PRIORITIES`; `view` defaults to `active` and `limit` to `100`. | 1, 2, 6 |
| 13 | `modules/goals/presentation/goal-page.response.dto.ts` (create) | `GoalPageResponseDto extends pageOf(GoalDetailsResponseDto, 'GoalPageResponseDto')`, `static from(page: Page<GoalDetailsView>)`, like `ProjectPageResponseDto`. | 4 |
| 14 | `modules/goals/presentation/goal.response.dto.ts` (modify) | `status` takes `GOAL_STATUSES` / `GoalStatus` (F5). The OpenAPI output is identical. | — |
| 15 | `modules/goals/presentation/goals.controller.ts` (modify) | `@Get() list(@CurrentPrincipal() principal, @Query() query: ListGoalsQueryDto): Promise<GoalPageResponseDto>`, `operationId: 'listGoals'`, `200 GoalPageResponseDto`, `400`/`401` `ApiErrorBody` (as `listProjects`). Defaults are `view ?? 'active'` and `limit ?? 100`. An absent filter → `null`. `after` comes from `parseGoalCursor`. No error mapping. | 1–7 |
| 16 | `modules/goals/goals.module.ts` (modify) | `provide(ListGoals, [UnitOfWork, CallerWorkspace, GoalRepository, ProjectReferences])`. | 4 |
| 17 | `apps/api/test/support/goals-test-module.ts` (modify, TEST_FIRST) | `listGoals: ListGoals` in `GoalsTestApp`, wired like `getGoal`. | 1–5 |
| 18 | `packages/api-client/openapi.json`, `packages/api-client/src/generated/**` (regenerate) | Regenerated with `pnpm --filter @archipelago/api openapi:generate`, never by hand (pattern 07). | 4, 6 |

## Impact

- **Fakes of abstract ports stop compiling.** TEST_FIRST adds a one-line `Promise.reject(new Error('unused'))` stub to each:
  - `findSummaries` is needed in `FakeProjectRepository` in `projects/application/{archive,update,restore,list,create,get}-project.spec.ts`. `project-references.spec.ts` gets a real fake instead.
  - `list` is needed in `FakeGoalRepository` in `goals/application/{get,create}-goal.spec.ts`.
  - The `ProjectReferences` fakes there are `as unknown as` casts and are not affected.
- **Must not change:**
  - `GET /goals/:id` and `POST /goals` keep their responses and schemas (row 14 is type-only).
  - `GET /projects` keeps its `limit` parsing; `list-projects.query.dto.spec.ts` stays green unchanged.
  - `summaryOf` and `lockForNewChild` are untouched.
- **OpenAPI:** the only additions are `listGoals` and `GoalPageResponseDto`. `test/openapi.e2e-spec.ts` fails on drift until row 18 runs.
- **Dependencies:** still `goals` → `projects/contracts` only.
- **Promote at HUMAN_ACCEPTANCE (F2), not a plan change:**
  - REVIEW lists the module-map `projects` line: "`summariesOf` reads a page's Projects' id, name and archived state in one query, filtered by the caller's Workspace (US-03-04-api)".
  - Pattern 10 gets no new rule.
  - Whether pattern 07's query-DTO bullet names `common/digits-to-number.ts` is decided at acceptance.

## Migration

None. `app.goals` and `goal_status` exist (US-03-01-api). No index (ADR-018 Index).

## Decisions

| # | Decision | Why |
| --- | --- | --- |
| D1 | `summariesOf` filters `workspace_id` in SQL. A missing or foreign ID is a plain `Error` → `500`. It deliberately calls **no** `assertWorkspaceResource`, so there is no `403` and no `warn`. This replaces the spec's "consistent with `summaryOf`" (F1). | ADR-011 Lists: a list never answers `403`. A caller's Goal whose Project is missing or foreign is an invariant breach (A1), not an access attempt. REVIEW must not change it back. |
| D2 | `summariesOf` returns a `ReadonlyMap` keyed by Project ID. | `ListGoals` merges by ID. |
| D3 | Move `digitsToNumber` to `src/common/digits-to-number.ts`; do not copy it (F7). | This is its second concrete use (`apps/api/AGENTS.md` `common/` rule). It is a transport helper with no business logic. The change to `projects` is a one-line import, and the story already touches that module. |
| D4 | `GOAL_VIEWS` and `GOAL_STATUSES` go in `goals/domain/goal-filters.ts`, and `GoalView` and `GoalResponseDto` use them (F5). | The DTO, port, OpenAPI and tests then share one value set. |
| D5 | Absent filters reach the port as `null`, and the controller applies every default. | Matches `ListProjects` (pattern 10). |
| D6 | No new library. | Uses only `class-validator`, `class-transformer`, `@nestjs/swagger` and Prisma `$queryRaw`. |

## AC → test matrix

Paths are under `apps/api/src/` except `test/…`.

| AC | Level | Test file | Cases |
| --- | --- | --- | --- |
| 1, 2, 6 | unit | `modules/goals/presentation/list-goals.query.dto.spec.ts` | Empty query OK. Each `view`/`status`/`priority` value OK. `view=deleted`, `status=archived`, `priority=1`, `priority=P4` → `is_in`. `projectId=abc` → `is_uuid`; an uppercase UUID is OK. `limit` `1`/`100` OK; `0` → `min`; `101` → `max`; `1.5`/`1e2`/`0x10`/`''` → `is_int`. Repeated `view` → `is_in`. Valid cursor kept; garbage → `invalid_cursor`. Unknown key → `whitelist_validation`. |
| 3, 6 | unit | `modules/goals/application/goal-cursor.spec.ts` | Round trip. Rejects: not base64url, not an array, length 2 or 4, priority `0`/`4`/`1.5`/`"1"`, non-string name, control character in the name, non-UUID id. |
| 3, 4, 5 | unit | `modules/goals/application/list-goals.spec.ts` | Workspace resolved in the same `tx`. Filters passed through with `take = limit + 1`. `nextCursor` set when more rows follow, `null` at exactly `limit`. **One** `summariesOf` call with the **unique** `projectId`s and the caller (F4). Each item has its `project`. Empty page → **no** `summariesOf` call and `{ items: [], nextCursor: null }`. A `summariesOf` rejection is rethrown unchanged. |
| 4 | unit | `modules/projects/application/project-references.spec.ts` (extend) | `summariesOf`: `[]` → empty map, no repository call. Several IDs → one `findSummaries` call with the IDs, `workspaceId` and `tx`. Keyed by ID. A missing ID → plain `Error` (not `WorkspaceAccessDeniedError`) and no `warn`. |
| 1, 2 | int | `modules/goals/infrastructure/prisma-goal-repository.list.int-spec.ts` | `active` (default) / `archived` / `all`. An active Goal of an archived Project is in `active` (D-03-21). `status`, `projectId` and `priority` each alone, each combined with every `view`, and all four together. |
| 3 | int | same file | P1 → P3, then name. The ADR-018 `uk-x-icu` row: case, apostrophe, `є`/`і`/`ї`/`ґ` against Latin. Keyset at `take` 2 with no gap or repeat, including equal priority. Two Goals of different Projects with the same priority and a **byte-identical name** are ordered by `id` across a page boundary (F3). |
| 5 | int | same file | Another Workspace's Goals are never listed under any filter or cursor. A foreign `projectId` → empty. An unknown UUID → empty (ADR-011 Tests). |
| 4 | int | `modules/projects/infrastructure/prisma-project-repository.find-summaries.int-spec.ts` | Several Projects (one archived) in one call with the right `archived`. A foreign-Workspace ID and an unknown ID are excluded. `[]` → `[]`. |
| 4, 5 | int | `modules/goals/application/list-goals.int-spec.ts` | On the real Unit of Work (`compileGoalsTestModule().listGoals`): items carry the Project's name and `archived`; `nextCursor` is followed to `null`; another Workspace's user → empty page. |
| 1, 4, 5 | e2e | `test/goals-list.e2e-spec.ts` | Default `200`: only non-archived Goals, in the `GoalDetailsResponseDto` shape (`version` present, no `nameKey`), with `project` per item. A filtered page (`view=all&status=completed&priority=P1&projectId=…`). Another user's Goals → `200` empty. A foreign `projectId` → `200` empty. |
| 3 | e2e | same file | `limit=1`: `nextCursor` is followed to `null` with no gap or repeat. |
| 6 | e2e | same file | Each invalid value → `400 validation_failed` with its key: `view`, `status`, `priority`, `projectId`, `limit`, `cursor`. Unknown key → `whitelist_validation`. Repeated key → `400`. |
| 7 | e2e | same file | No session → `401 session_invalid`. Past the absolute limit → `401 session_expired` (as `projects-list.e2e-spec.ts`). |
| 4, 6 | e2e | same file (OpenAPI block) | `listGoals`: `200 GoalPageResponseDto` (items are `GoalDetailsResponseDto`; `nextCursor` nullable and required), `400`/`401` `ApiError`, query enums for `view`, `status` and `priority`. |

Two claims are not tested directly:

- **"No query runs on a `400`" (AC-6):** the e2e `400`s go through the real pipe, which rejects before the controller runs.
- **"No SQL join to `app.projects`" (AC-4):** REVIEW reads it in the diff (F4).

## Checks

Beyond `pnpm lint`, `pnpm typecheck`, `pnpm test` and `pnpm format:check`:

1. `pnpm db:up`, then run one after the other:
   - `pnpm --filter @archipelago/api test:int`
   - `pnpm --filter @archipelago/api test:e2e`
2. `pnpm --filter @archipelago/api openapi:generate` leaves no diff beyond the committed regeneration, and `test/openapi.e2e-spec.ts` is green.
3. `pnpm --filter @archipelago/web prisma:generate`, then `pnpm --filter @archipelago/web typecheck`: the regenerated client must not break the web.
4. In the diff: no `app.projects` in `goals/`, and no `goals` import in `projects/`.
