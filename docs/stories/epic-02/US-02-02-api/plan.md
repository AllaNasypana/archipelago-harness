---
artifact_type: implementation_plan
story: US-02-02-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-11-26T19:16:51Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-02/US-02-02-api/story.md, version: 2 }
  - { path: docs/stories/epic-02/US-02-02-api/context.md, version: 1 }
  - { path: docs/stories/epic-02/US-02-02-api/spec.md, version: 2 }
  - { path: docs/stories/epic-02/US-02-02-api/spec-review.md, version: 2 }
feedback:
  - { at: 2026-11-26T19:16:51Z, from: PLANNING, key: rework }
---

# US-02-02-api — Plan

## Feedback addressed

- REWORK (size 20129 > 15000 after Prettier): Changes, Decisions and the AC → test matrix turned from wide tables into lists; content, F5 and F6 kept unchanged.

## Approach

Add one read endpoint to `ProjectsController`, one use case `ListProjects`, one port method `ProjectRepository.list` implemented as a collated, keyset `$queryRaw` (ADR-018). The cursor is split as the spec says: a technical codec in `src/common/cursor.ts` (base64url of a JSON array) and the Project tuple shape in `projects/application/project-cursor.ts`. `Page<T>` and an OpenAPI page-schema factory live in `src/common/page.ts` (ADR-013 Consequences). The query DTO validates `status`, `limit`, `cursor` before any SQL runs, so nothing unchecked reaches PostgreSQL. No schema change, no new module, port or dependency; the row→view mapper of `create` is extracted and reused.

## Changes

Order: common → domain → application → infrastructure → presentation → module → test support → contract. Paths under `apps/api/` unless stated.

1. `src/common/cursor.ts` (create) — AC-5, AC-6. `encodeCursor(values: readonly (string | number)[]): string` (base64url, no padding, of `JSON.stringify`); `decodeCursor(raw: string): unknown[] | null`. Canonical check `Buffer.from(raw,'base64url').toString('base64url') === raw` (rejects padding, `+/`, stray chars), then `JSON.parse` in try/catch, must be an array. Never throws.
2. `src/common/page.ts` (create) — AC-1, AC-5. `type Page<T> = { items: T[]; nextCursor: string | null }`; `pageOf<T>(item: Type<T>, name: string): Type<Page<T>>` returns a class with `@ApiProperty({type:[item]}) items` and `@ApiProperty({type:String, nullable:true}) nextCursor`, named via `Object.defineProperty(cls,'name',{value:name})`. Both required in the schema.
3. `src/modules/projects/domain/project-status-filter.ts` (create) — AC-1, AC-2. `PROJECT_STATUS_FILTERS = ['active','archived','all'] as const`; `type ProjectStatusFilter`.
4. `src/modules/projects/application/project-cursor.ts` (create) — AC-5, AC-6. `type ProjectCursor = { priority: Priority; name: string; id: string }`; `formatProjectCursor(item: ProjectView): string` (`encodeCursor([priorityToNumber, name, id])`); `parseProjectCursor(raw: string): ProjectCursor | null` — `decodeCursor`, then exact shape `[1|2|3, string without \p{Cc}, UUID]`; never throws.
5. `src/modules/projects/application/project-repository.ts` (modify) — AC-1…AC-5. Port `abstract list(query: { workspaceId: string; status: ProjectStatusFilter; after: ProjectCursor | null; take: number }, tx: TransactionContext): Promise<ProjectView[]>`.
6. `src/modules/projects/application/list-projects.ts` (create) — AC-1, AC-4, AC-5. `ListProjects.execute(command: { userId: string; status: ProjectStatusFilter; limit: number; after: ProjectCursor | null }): Promise<Page<ProjectView>>`. One `unitOfWork.run`: `callerWorkspace.of` → `projects.list({..., take: limit + 1})`; more than `limit` rows → drop the extra, `nextCursor = formatProjectCursor(last kept)`, else `null`.
7. `src/modules/projects/infrastructure/prisma-project-row.ts` (create) — AC-1, AC-2. Shared row→`ProjectView` mapper `toProjectView(row)`, extracted from `create` (`archivedAt`/`archived_at` normalised by the caller); reuses `priorityFromColumn`. Avoids two copies of the status derivation.
8. `src/modules/projects/infrastructure/prisma-project-repository.ts` (modify) — AC-1…AC-5. `create` uses the shared mapper. Add `list`: `prismaClientOf(tx).$queryRaw` with `Prisma.sql`/`Prisma.empty` fragments exactly as spec "Persistence" (workspace, status fragment, expanded keyset OR-form with `COLLATE "uk-x-icu"`, `ORDER BY`, `LIMIT`). Maps snake_case columns, `priority` via `priorityFromColumn(Number(...))`.
9. `src/modules/projects/presentation/project-cursor.validator.ts` (create) — AC-6. `IsProjectCursor(): PropertyDecorator`, `registerDecorator` named `invalidCursor` (→ `invalid_cursor`); `validate` = `typeof v === 'string' && parseProjectCursor(v) !== null`. Same style as `project-field.validators.ts`.
10. `src/modules/projects/presentation/list-projects.query.dto.ts` (create) — AC-2, AC-6. `ListProjectsQueryDto` per spec "Request DTO": `status?` (`@IsOptional @IsIn`, `@ApiPropertyOptional({enum, default:'active'})`); `limit?` (`@Transform` `/^\d+$/`→Number; `@IsOptional @IsInt @Min(1) @Max(100)`; `@ApiPropertyOptional({type:'integer',minimum:1,maximum:100,default:100})`); `cursor?` (`@IsOptional @IsProjectCursor`).
11. `src/modules/projects/presentation/project-page.response.dto.ts` (create) — AC-1, AC-5. `class ProjectPageResponseDto extends pageOf(ProjectResponseDto, 'ProjectPageResponseDto')`; `static from(page: Page<ProjectView>): ProjectPageResponseDto` mapping items with `ProjectResponseDto.from`.
12. `src/modules/projects/presentation/projects.controller.ts` (modify) — AC-1…AC-7. Inject `ListProjects`; `@Get() @UseGuards(SessionGuard) @ApiBearerAuth() @ApiOperation({operationId:'listProjects'}) list(@CurrentPrincipal() principal, @Query() query: ListProjectsQueryDto): Promise<ProjectPageResponseDto>`; defaults `status ?? 'active'`, `limit ?? 100`; `after = query.cursor ? parseProjectCursor(query.cursor) : null`. `@ApiOkResponse`/`@ApiBadRequestResponse`/`@ApiUnauthorizedResponse` as in `create`.
13. `src/modules/projects/projects.module.ts` (modify) — AC-1. `provide(ListProjects, [UnitOfWork, CallerWorkspace, ProjectRepository])`.
14. `test/support/projects-test-module.ts` (modify) — tests of AC-3…AC-5. Add `listProjects: ListProjects` to `ProjectsTestApp`, wired by hand like `createProject`.
15. `test/support/project-fixtures.ts` (modify) — tests of AC-2…AC-5. `insertProject(options: { workspaceId; name; nameKey; priority; id?; archived?: boolean; description? }): Promise<string>` — raw insert with explicit `id`/`archived_at`, returns the id (existing `insertProjectRaw` unchanged).
16. `packages/api-client/openapi.json`, `packages/api-client/src/generated/*` (regenerate) — contract. `pnpm --filter @archipelago/api openapi:generate`; commit the output, never hand-edit (pattern §7).

## Impact

- `create` behavior and response unchanged; only its row mapping moves to the shared mapper (`create-project`/repository tests must stay green).
- `ProjectRepository` gains an abstract method: any hand-written fake of it (e.g. in `create-project.spec.ts`) needs a `list` stub; the test writer handles it.
- OpenAPI gains `GET /api/v1/projects` and `ProjectPageResponseDto`; the drift test and generated client change. No web code touched.
- `common/` gains `cursor.ts`, `page.ts`: technical only, no Project knowledge (AGENTS.md §3.8); allowed by ADR-013 Consequences over the "two use cases" rule (R11).
- Review notes: F6 — tests compare `fieldErrors` code lists as sets (`expect.arrayContaining` + length), not by order. F5 — adopted: one integration case with two byte-identical names (distinct `nameKey`s, explicit `id`s) paged with `limit` 1 exercises the third keyset branch and `id` order.
- Promotion (ADR-013/018 → topic, api-patterns §4, ADR-018 wording) is at HUMAN_ACCEPTANCE, not in this story.

## Migration

None. No `schema.prisma` or migration change (ADR-018 Query). The column keeps the database default collation; the local `postgres:18.6-alpine` provides `uk-x-icu` (R12).

## Decisions

- **Keyset form:** expanded `OR` form (spec Open points), each name comparison carries `COLLATE "uk-x-icu"`; a row comparison `(a,b,c) > (...)` cannot carry per-column collation reliably, so it is not used.
- **Page OpenAPI schema:** `pageOf()` mixin factory in `common/page.ts`, one named subclass per list (Nest Swagger needs a named class; generics are erased). A second use (Goals) reuses it.
- **`limit` conversion:** explicit `@Transform` (`enableImplicitConversion: false`, R13); only `/^\d+$/` strings become numbers, so `0x10`, `1e1`, `2.5`, empty stay strings and fail `is_int`.
- **Cursor validation:** in the DTO validator (400 before the use case) and parsed again in the controller (`parseProjectCursor` is pure and cheap) — avoids a transformer that would change the DTO's string type and OpenAPI.
- **Priority in the SQL:** bound `::smallint` param from `priorityToColumn`; row `priority` read back with `priorityFromColumn`.
- **New dependency / ADR:** none. ADR-013, ADR-018 (Accepted), ADR-011, ADR-008, ADR-012 apply as is.

## AC → test matrix

Test files are written by TEST_FIRST. Codes in `fieldErrors` are compared as sets (F6).

- **AC-5, AC-6 — unit — `src/common/cursor.spec.ts`:** round trip incl. Unicode; empty; padded; `+`/`/` chars; bad base64url; bad JSON; non-array JSON; never throws.
- **AC-5, AC-6 — unit — `src/modules/projects/application/project-cursor.spec.ts`:** valid; round trip with `Здоров'я`/`здоров’я`; arity 2/4; priority 0/4/`"1"`/1.5; non-string name; NUL and other `\p{Cc}`; non-UUID id; format uses the stored name.
- **AC-1, AC-2, AC-5 — unit — `src/modules/projects/application/list-projects.spec.ts`:** passes `workspaceId`, `status`, `after`, `take = limit + 1`; `limit` rows → `nextCursor: null`; `limit + 1` → drops the extra, cursor of the last kept; 0 rows → `{items: [], nextCursor: null}`; runs in the UoW.
- **AC-2, AC-6 — unit — `src/modules/projects/presentation/list-projects.query.dto.spec.ts`:** `status` active/archived/all ok, absent ok, `foo`/`Active`/empty/array → `is_in`; `limit` 1, 100, absent ok; `0` → `min`; `101` → `max`; `2.5`, `abc`, `0x10`, `1e1`, empty → `is_int` (+ min/max as observed); `cursor` empty/garbage → `invalid_cursor`, valid ok; unknown key → `whitelist_validation`.
- **Integration — `src/modules/projects/infrastructure/prisma-project-repository.int-spec.ts`:**
  - AC-1, AC-2: Active default set; Archived; All; `status` per item; item shape (no `name_key`).
  - AC-3: ADR-018 row `Гра … Banana` in one Priority with ids in reverse order; mixed priorities P1→P3; same order for each status.
  - AC-4: other Workspace's user lists → `items: []`; own rows absent from the other's list; empty Workspace; other-Workspace rows unreachable by cursor.
  - AC-5 (via `ListProjects` from the test module): walk with `limit` 1 and 2 equals the AC-3 order, no gap/repeat; exactly-full last page → `null`; boundaries `Здоров'я`→`здоров’я`, `Якість`→`apple`, `apple`→`Apple`; cursor under another `status`; two byte-identical names (distinct `nameKey`s) split by `limit` 1 (F5).
- **AC-1…AC-7 — e2e — `test/projects-list.e2e-spec.ts`:** default Active / `archived` / `all`; `status=foo`, `Active`, empty, repeated → 400 `is_in`; order in one list; other user → 200 `{items:[],nextCursor:null}`; follow `nextCursor` to `null`; `limit` 0/101/2.5/abc → 400; bad cursor → `invalid_cursor`; unknown key → 400; no cookie/expired/invalid token → 401.
- **Contract — e2e — `test/openapi.e2e-spec.ts` (existing drift test):** stays green after regeneration; add an assertion that `listProjects` and `ProjectPageResponseDto` (required `items`, nullable `nextCursor`) are present.

## Checks

- `pnpm --filter @archipelago/api openapi:generate`, then `git diff --stat packages/api-client` shows only the expected additions.
- `pnpm --filter @archipelago/api test:int` and `test:e2e` (needs `pnpm db:up`; the ICU collation must exist: `SELECT 1 FROM pg_collation WHERE collname = 'uk-x-icu'`).
- Baseline `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm format:check`; `pnpm build` for the api and api-client.
- Review reads the SQL: bound parameters only, no `OFFSET`, `workspace_id` filter present, collation on `ORDER BY` and on each keyset name comparison.
