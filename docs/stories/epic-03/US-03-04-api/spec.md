---
artifact_type: specification
story: US-03-04-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-03T15:22:22Z
produced_by: spec-writer
risk: high
inputs:
  - { path: docs/stories/epic-03/US-03-04-api/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-04-api/context.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-04-api/clarification.md, version: 1 }
---

# US-03-04-api — List Goals with filters

## Summary

`GET /api/v1/goals` returns the caller's Goals as an ADR-013 page, filtered by archive view, status, Project and Priority, ordered Priority → Name (`uk-x-icu`) → ID. Each item is the Goal details shape; Project name and archive state come from one new batch `ProjectReferences` call per page. Risk raised `normal` → `high`: the story changes `goals` and the `projects` contract (clarification C1).

## Acceptance criteria

- **AC-1** Given no `view`, when listing, then only Goals with `archived_at IS NULL` are returned; `view=archived` returns only archived Goals; `view=all` both. A Goal's Project's archive state never filters (an active Goal of an archived Project is listed in `active` with `project.archived: true`). _(GOAL-AC-14, D14, FR-017, D-03-21)_
- **AC-2** Given `status` (`active`/`completed`), `projectId`, `priority` and `view`, when listing, then each filter works alone and every combination ANDs. _(GOAL-AC-14, GOAL-AC-15, FR-017)_
- **AC-3** Given any filters, when listing, then rows are ordered `priority` P1→P3, `name COLLATE "uk-x-icu"`, `id`; `limit` (1–100, default 100) and `cursor` page it by keyset with no gap or repeat; `nextCursor` is `null` on the last page. _(GOAL-AC-13, ADR-013, ADR-018)_
- **AC-4** Given a listed Goal, then the item is `GoalDetailsResponseDto` (D-03-17, `version` included, ADR-012), and the page's Projects are read by one `ProjectReferences.summariesOf` call, never one call per item and never a SQL join to `app.projects`. _(GOAL-AC-12, D-03-22, D-02-02, C1, ADR-012)_
- **AC-5** Given Goals of another Workspace, or a `projectId` of another Workspace or of no Project, when listing, then they are absent and the answer is `200` with an empty page (no `403`/`404`, no contract call when the page is empty). _(GOAL-AC-39, NFR-002, ADR-011, R2)_
- **AC-6** Given an invalid `view`, `status`, `priority`, `projectId`, `limit` or `cursor`, an unknown or repeated query key, then `400 validation_failed` with `fieldErrors.<param>` and no query runs. _(GOAL-AC-18, D-03-20, ADR-008, ADR-013)_
- **AC-7** Given no valid session, then `401 session_invalid` / `session_expired`. _(NFR-002, pattern 08)_

## Out of scope

- Per-Project Goal counts (US-03-09-api, D-03-04); Overdue (US-03-12-api): `deadline` is only part of the shape.
- URL normalization and default view on the page (US-03-04-web, US-03-05-web).
- Any index on `app.goals` (ADR-018 Index) and any schema change.
- Context quotes not exercised here: BR-009 (read-only archived Project: no write in this story), NFR-010 (met by one batch call; no load test), ADR-006 (only `deadline` string and `createdAt` already mapped by the existing row mapper), ADR-005 beyond `IsUUID`.

## Design — api

### Endpoints

| Method | Path            | Auth           | Success | operationId |
| ------ | --------------- | -------------- | ------- | ----------- |
| GET    | `/api/v1/goals` | `SessionGuard` | `200`   | `listGoals` |

Controller `GoalsController.list` (new route beside `get`/`create`); responses documented: `200 GoalPageResponseDto`, `400`/`401` as `ApiErrorBody`. The generated client in `packages/api-client` is regenerated from the OpenAPI document, never edited by hand.

### Request DTO — `ListGoalsQueryDto` (`goals/presentation/list-goals.query.dto.ts`)

| Param       | Type / rule                                                                                               | Absent     |
| ----------- | --------------------------------------------------------------------------------------------------------- | ---------- |
| `view`      | `@IsOptional @IsIn(['active','archived','all'])` → `is_in` (`status` is the Goal status)                  | `active`   |
| `status`    | `@IsOptional @IsIn(['active','completed'])` → `is_in`                                                     | no filter  |
| `projectId` | `@IsOptional @IsUUID()` → `is_uuid` (ADR-005); no lowercase transform: compare as `uuid`                  | no filter  |
| `priority`  | `@IsOptional @IsIn(PRIORITIES)`: wire form `P1`/`P2`/`P3`, as `GoalResponseDto`; the web maps URL `1`–`3` | no filter  |
| `limit`     | `digitsToNumber` transform, `@IsInt @Min(1) @Max(100)`; default 100 in the controller                     | 100        |
| `cursor`    | `@IsOptional @IsGoalCursor()` registered as `invalidCursor` → `invalid_cursor`                            | first page |

- `digitsToNumber` is copied into `goals` (only `contracts/` crosses modules; pattern 10). A repeated key arrives as an array and fails its rule; an unknown key is `whitelist_validation` (pattern 07). Value sets live in `goals/domain/` (`GOAL_VIEWS`, reuse of the existing status type) so DTO, port and tests share them.
- `projectId` is validated as UUID only; a valid UUID of a foreign or unknown Project is AC-5, not `400`.

### Response DTO

`GoalPageResponseDto extends pageOf(GoalDetailsResponseDto, 'GoalPageResponseDto')` → `{ items: GoalDetailsResponseDto[], nextCursor: string | null }` (`src/common/page.ts`). Item mapping reuses `GoalDetailsResponseDto.from`; no new item fields (D-03-22). `name_key` never returned.

### Errors

| Status | Code                                  | When                                                                                                     |
| ------ | ------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| 400    | `validation_failed`                   | AC-6; `fieldErrors.view\|status\|projectId\|priority\|limit\|cursor`, unknown key `whitelist_validation` |
| 401    | `session_invalid` / `session_expired` | AC-7, from `SessionGuard`                                                                                |
| 500    | `internal_error`                      | a page's Goal whose Project summary is missing (invariant breach, A1); no `403`/`404` exists             |

### Authorization

Any signed-in user; the Workspace comes from `CallerWorkspace.of(principal.userId, tx)` inside one `UnitOfWork.run` (ADR-011); no Workspace ID on the wire. Every query carries `workspace_id`; a foreign Workspace's rows and a foreign `projectId` yield an empty page, never `403`, no ADR-011 `warn` log.

### Domain rules

| Rule                                                             | Owner                                                                  |
| ---------------------------------------------------------------- | ---------------------------------------------------------------------- |
| Archive view filters only the Goal's own `archived_at` (D-03-21) | `goals` repository predicate                                           |
| Absent `view` = `active` (D14)                                   | `ListGoalsQueryDto` default applied in the controller                  |
| Total order priority, name (`uk-x-icu`), id (ADR-013/018)        | `goals` repository                                                     |
| Project name / archived state of a Goal's Project (C1, D-02-02)  | `projects` via `ProjectReferences`; `goals` never reads `app.projects` |

### Application, ports and contract

| Piece                                                                                                 | Signature / behavior                                                                                                                                                                                                                                                                                                                                                                                                                          |
| ----------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `goals/application/list-goals.ts` `ListGoals.execute`                                                 | `({ userId, view, status?, projectId?, priority?, limit, after: GoalCursor \| null }) => Promise<Page<GoalDetailsView>>`. One `UnitOfWork.run`: resolve Workspace, `goals.list` with `take = limit + 1`, slice, then **if items is non-empty** one `projectReferences.summariesOf({ projectIds: unique(items.projectId), caller }, tx)`; merge `project`; `nextCursor = hasMore ? formatGoalCursor(last) : null`.                             |
| `goals/application/goal-cursor.ts`                                                                    | `GoalCursor = { priority, name, id }`; `formatGoalCursor(GoalView)`, `parseGoalCursor(raw)`: tuple `[priority 1–3, stored name, id]`, rejects control characters in name and non-UUID id (same checks as `project-cursor.ts`, goals-owned).                                                                                                                                                                                                   |
| `goals/presentation/goal-cursor.validator.ts`                                                         | `IsGoalCursor()` over `parseGoalCursor`, registered as `invalidCursor`.                                                                                                                                                                                                                                                                                                                                                                       |
| `GoalRepository.list` (port, `goal-repository.ts`)                                                    | `(query: { workspaceId; view; status?; projectId?; priority?; after: GoalCursor \| null; take: number }, tx) => Promise<GoalView[]>`.                                                                                                                                                                                                                                                                                                         |
| `PrismaGoalRepository.list`                                                                           | `$queryRaw` with `Prisma.sql` fragments; reuses `GoalRow` → `toGoalView`; `WHERE workspace_id = $ws` AND optional `archived_at IS NULL`/`IS NOT NULL` (view), `status = ${s}::app.goal_status`, `project_id = ${p}::uuid`, `priority = ${n}` (column 1–3); keyset in expanded `OR` form on `(priority, name COLLATE "uk-x-icu", id)`; `ORDER BY priority, name COLLATE "uk-x-icu", id LIMIT take`. Keyset compares the stored name (ADR-018). |
| `ProjectReferences.summariesOf` (new, `projects/application/project-references.ts`, already exported) | `({ projectIds: string[]; caller: { userId; workspaceId } }, tx) => Promise<ReadonlyMap<string, { id; name; archived }>>`. Empty input → empty map, no query. One query by IDs **and** `workspace_id = caller.workspaceId`; an ID with no row (missing or foreign) → plain `Error` (invariant breach, A1), consistent with `summaryOf`.                                                                                                       |
| `ProjectRepository.findSummaries` (new port method, `PrismaProjectRepository`)                        | `(ids: string[], workspaceId: string, tx) => Promise<{ id; name; archived }[]>`, one `$queryRaw` with `id = ANY(${ids}::uuid[])`, `archived = archived_at IS NOT NULL`. No lock.                                                                                                                                                                                                                                                              |

`GoalsModule` provides `ListGoals` (factory with `UnitOfWork`, `CallerWorkspace`, `GoalRepository`, `ProjectReferences`, as `GetGoal`). No new module dependency: `goals` → `projects` already exists (module map), never the reverse.

### Persistence

No Prisma schema or migration change; `app.goals` columns and `goal_status` enum exist (US-03-01-api). No index (ADR-018 Index, R8).

### Side effects

None (read only; no outbox, no email, no log line).

### Shared vectors

None: no web form mirrors these rules. The web builds the query from a normalized URL (US-03-05-web) and sends only known values (D-03-20), so ADR-004 sets are not needed; the API is the authority and is tested directly (below).

### Required tests (levels per pattern 03; the plan maps them to ACs)

| Level | What                                                                                                                                                                                                                                                                                                                                                                                                                                      | ACs          |
| ----- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------ |
| unit  | `ListGoalsQueryDto` accept/reject per param incl. repeated key, `limit` 0/101/`1.5`/`1e2`, non-UUID; `goal-cursor` round trip and rejects (shape, priority 0/4, control char, non-UUID); `ListGoals` with fakes: `limit + 1`, `nextCursor`, one batch call, no call on empty page, missing summary → error; `summariesOf` with fake repo                                                                                                  | AC-3,4,5,6   |
| int   | `PrismaGoalRepository.list`: each filter alone and combined with each `view`; Goal of an archived Project in `active`; keyset across pages (no gap/repeat) including equal priority; the ADR-018 `uk-x-icu` order row (case, apostrophe, Ukrainian letters); other Workspace and foreign `projectId` → empty. `PrismaProjectRepository.findSummaries` / `summariesOf`: batch of several Projects in one call, foreign ID excluded → error | AC-1,2,3,4,5 |
| e2e   | `GET /goals`: `401` without a session; `400` per invalid value with its `fieldErrors` key; unknown key; filtered `200` page with `project` per item; another user's Goals → empty `200`; OpenAPI lists `listGoals` with `GoalPageResponseDto`                                                                                                                                                                                             | AC-1,4,5,6,7 |

## Open points

- Priority wire form is `P1`–`P3` (matches `GoalResponseDto`; the web maps URL `1`–`3`, epic §3.1); US-03-05-web and US-03-10-web depend on it.
- Module map (`docs/architecture/module-map.md`, `projects` row) must list `summariesOf` beside `summaryOf`; the plan lists it as a change. Pattern 10 gets no new rule: the `goals` list follows it.
- `summariesOf` returns a `Map`; if the plan prefers an array for contract simplicity it may switch without changing ACs.
