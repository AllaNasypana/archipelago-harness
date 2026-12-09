---
artifact_type: implementation_plan
story: US-04-06-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-09T20:40:00Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-04/US-04-06-api/story.md, version: 3 }
  - { path: docs/stories/epic-04/US-04-06-api/context.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-06-api/spec.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-06-api/spec-review.md, version: 1 }
---

# US-04-06-api — Plan

## Approach

Add one read, `GET /contributions/total`, as a new `GetContributionTotal` use case and one
`ContributionRepository.total` method (a single `SUM`/`COUNT` `$queryRaw` with the list's terms plus
`id <>`). The range and Goal-ID resolution that `ListContributions` does inline moves into one
function in `application/`, used by both use cases (two concrete users, `apps/api/AGENTS.md`); the
list's behavior and tests do not change. The query DTO shares its four filter fields with the list
DTO through a base class. Nothing is stored and no schema changes, so AC-3 holds by construction.
The checked-in OpenAPI and client are regenerated (spec-review F1).

## Changes

| #   | File (create / modify)                                                                       | What and why                                                                                                                                                                                                                                                                                                                                           | AC                |
| --- | -------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------- |
| 1   | `apps/api/src/modules/contributions/application/contribution-filter.ts` (create)             | `resolveContributionFilter(ports: { goals: GoalReferences; calendar: WeekCalendar }, input: { workspaceId: string; caller: { userId: string; workspaceId: string }; tx: TransactionContext; from: string \| null; to: string \| null; projectId: string \| null; goalId: string \| null }): Promise<{ from: string \| null; to: string \| null; goalIds: string[] \| null }>`. Current week when both dates are null; `projectId`/`goalId` → `goalIds` plain AND (D-04-06). Moved verbatim from `ListContributions`. | AC-1, AC-4        |
| 2   | `application/list-contributions.ts` (modify)                                                 | Call #1 instead of the inline block; keep the `goalIds?.length === 0` → `empty` return and constructor unchanged.                                                                                                                                                                                                                                      | AC-1 (no change)  |
| 3   | `application/contribution-repository.ts` (modify)                                            | Add `ContributionTotalFilter { workspaceId; from; to; goalIds: string[] \| null; excludeId: string \| null }` and `abstract total(filter, tx): Promise<{ totalMinutes: number; count: number }>`.                                                                                                                                                       | AC-1..AC-4        |
| 4   | `application/get-contribution-total.ts` (create)                                             | `class GetContributionTotal(unitOfWork, callerWorkspace, contributions, goals, calendar)`; `execute(command: { userId; from; to; projectId; goalId; excludeId: string \| null }): Promise<ContributionTotal>` (`{ from, to, totalMinutes, count }`, exported type). Runs in `unitOfWork.run`; `goalIds` `[]` → `{ from, to, totalMinutes: 0, count: 0 }` without querying, **keeping the applied range** (F2). | AC-1..AC-4        |
| 5   | `infrastructure/prisma-contribution-repository.ts` (modify)                                  | Implement `total`: `SELECT COALESCE(SUM(duration_minutes),0)::bigint, COUNT(*)::bigint FROM app.contributions WHERE <list terms> [AND id <> $::uuid]`; convert both `bigint` to `number` (R8). Reuse the list's term-building (extract a private `termsOf(filter)` if it avoids a second copy).                                                         | AC-1..AC-4        |
| 6   | `presentation/contribution-filter.query.dto.ts` (create)                                     | `ContributionFilterQueryDto` base: `from?`, `to?`, `projectId?`, `goalId?` with the decorators now on the list DTO (moved, not changed).                                                                                                                                                                                                              | AC-5              |
| 7   | `presentation/list-contributions.query.dto.ts` (modify)                                      | `extends ContributionFilterQueryDto`; keeps `limit`, `cursor` only.                                                                                                                                                                                                                                                                                    | (no change)       |
| 8   | `presentation/get-contribution-total.query.dto.ts` (create)                                  | `GetContributionTotalQueryDto extends ContributionFilterQueryDto` adding `excludeId?` (`@ApiPropertyOptional({ format: 'uuid' }) @IsOptional @IsUUID`). No `limit`/`cursor`: global whitelist refuses them.                                                                                                                                            | AC-2, AC-5        |
| 9   | `presentation/contribution-total.response.dto.ts` (create)                                   | `ContributionTotalResponseDto`: `from: string \| null` and `to: string \| null` (`@ApiProperty({ type: String, format: 'date', nullable: true })`), `totalMinutes: number`, `count: number` (integer); `static from(total: ContributionTotal)`. Pattern: `goal-counts.response.dto.ts`.                                                                | AC-1              |
| 10  | `presentation/contributions.controller.ts` (modify)                                          | Inject `GetContributionTotal`; `@Get('total')` `getContributionTotal` (`SessionGuard`, `ApiBearerAuth`, `ApiOkResponse`, 400, 401 as the list), placed right after `list`; `try/catch → toApiError`.                                                                                                                                                  | AC-1..AC-6        |
| 11  | `contributions.module.ts` (modify)                                                           | `provide(GetContributionTotal, [UnitOfWork, CallerWorkspace, ContributionRepository, GoalReferences, WeekCalendar])`.                                                                                                                                                                                                                                 | all               |
| 12  | `apps/api/test/support/contributions-test-module.ts` (modify)                                | Expose `getContributionTotal: GetContributionTotal` (test-support setup only; no new fixture otherwise).                                                                                                                                                                                                                                              | tests             |
| 13  | `packages/api-client/openapi.json`, `packages/api-client/src/generated/**` (regenerate)      | `pnpm --filter @archipelago/api openapi:generate`; commit both (pattern 07; `openapi.e2e-spec.ts` fails on drift). Never hand-edited.                                                                                                                                                                                                                 | contract          |

## Impact

- `ContributionRepository` gains an abstract method: `FakeContributionRepository` in
  `list-contributions.spec.ts` and the fake in `create-contribution.spec.ts` need a `total` stub
  (setup only, no expectation changes; TEST_FIRST adds it so typecheck passes).
- `ListContributions`: same ports, same calls and order (`currentWeek`, `idsOfProject`, `list`);
  its spec and e2e must stay green unchanged. `ListContributionsQueryDto` keeps the same fields,
  errors and OpenAPI output; `list-contributions.query.dto.spec.ts` unchanged.
- OpenAPI gains one path and one schema; no other operation changes.
- No schema, migration, index or ADR change; no new library.

## Patterns

| §   | Topic                  | How the plan follows it (Changes #)                                                                                                                                                  |
| --- | ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 01  | Unit of Work           | A read in `unitOfWork.run`, contract reads take `tx`, no lock, no write: #4                                                                                                          |
| 03  | Tests                  | Unit `*.spec.ts` beside code, int `*.int-spec.ts`, e2e in `test/`; `@archipelago/shared` built first for the vectors; `createUserWithWorkspace()` and `FakeClock`; no DB in unit: matrix |
| 07  | HTTP errors            | `400 validation_failed` through the global pipe, `401` by `SessionGuard`, no new code or `toApiError` branch, OpenAPI regenerated and committed: #8, #10, #13                         |
| 08  | Authentication         | Workspace from `CallerWorkspace.of(userId, tx)`, never from input; `SessionGuard`: #4, #10                                                                                           |
| 10  | Lists                  | Not a list: no `Page<T>`, no cursor, `{...}` read model like `GET /goals/counts`; ADR-013 `totalCount` untouched: #9, #10                                                            |
| —   | Module map / AGENTS.md | Only `contributions` files; goals via `GoalReferences`, week via `WeekCalendar` contracts; shared filter code extracted once for two users: #1, #6                                   |

## Migration

None. No Prisma change; the index `contributions_workspace_id_date_id_idx` already serves the range.

## Decisions

- Own endpoint, not a field of the list page (C3, ADR-013): chosen; the total is not recomputed per page.
- Filter resolution as a plain function taking the two ports, not a new injectable class: no new
  provider, `ListContributions` constructor and its existing spec setup stay as they are.
- Raw SQL `SUM`/`COUNT` like `list` (the module's raw-SQL pattern); `bigint` → `number` in the adapter.
- No library, no ADR needed.

## AC → test matrix

| AC               | Test level  | Test file                                                                                              | Cases (incl. boundaries)                                                                                                                                                                                                                                                                     |
| ---------------- | ----------- | ------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC-1, AC-4       | unit        | `apps/api/src/modules/contributions/application/contribution-filter.spec.ts`                           | both dates null → current week; `to` alone → `{from: null, to}` no calendar call; `from` alone; both as given; `projectId` only; `goalId` only; both in project; `goalId` not in project → `goalIds` `[]`                                                                                      |
| AC-1..AC-4       | unit        | `apps/api/src/modules/contributions/application/get-contribution-total.spec.ts`                        | default week returned as range; `to` alone → `from: null`; `from` alone → `to: null`; empty `goalIds` → 0/0 **with range**, repository not called (F2); passes `excludeId` and `goalIds`; runs in one `tx`; Workspace from caller                                                              |
| AC-1..AC-4       | integration | `apps/api/src/modules/contributions/infrastructure/prisma-contribution-repository.total.int-spec.ts`   | sum and count over more than 25 rows; empty → 0/0 (not null); `from` bound inclusive, `to` bound inclusive, day before/after excluded (F3); `from` alone, `to` alone; `goalIds` subset; `goalIds` `[]`-not-passed; `excludeId` removes one row; unknown/foreign/out-of-range `excludeId` removes nothing; other Workspace's rows never count; finalized-week and archived-Goal rows count (R1) |
| AC-5             | unit        | `apps/api/src/modules/contributions/presentation/get-contribution-total.query.dto.spec.ts`             | iterates `dateRangeVectors` (ADR-004, from `@archipelago/shared/validation-vectors`); empty query ok; every param ok; bad `from`/`to` date; `from` > `to` → `date_range_order` on both; non-UUID `projectId`/`goalId`/`excludeId`; `limit`, `cursor`, unknown key → `400`                      |
| AC-1..AC-6       | e2e         | `apps/api/test/contributions-total.e2e-spec.ts`                                                        | 30 rows (over one page) → full sum/count; no dates → current week via `FakeClock`, Sunday row in, next Monday row out (F3); `to` alone → `from: null`; `from` alone → `to: null`; `from`=`to` day total across Goals; same with `excludeId` (not counted); unknown, foreign and out-of-range `excludeId` → `200`, nothing left out; malformed `excludeId` → `400` `fieldErrors.excludeId`; create via `POST` → `UPDATE duration_minutes` → read → `DELETE` row → read (AC-3); no match → `200` 0/0 with range; foreign `goalId`/`projectId`, `goalId` of another Project → 0/0 with range; other Workspace's rows not counted; `from`>`to`, bad date, bad UUID, `limit`/`cursor` → `400`; no/invalid session → `401` |
| AC-1 (existing)  | e2e         | `apps/api/test/contributions-list.e2e-spec.ts`, `list-contributions.spec.ts`, `list-contributions.query.dto.spec.ts` | not changed; must stay green after the extraction (#1, #2, #6, #7)                                                                                                                                                                                                                           |
| contract         | e2e         | `apps/api/test/openapi.e2e-spec.ts`                                                                    | not changed; fails if #13 is not regenerated                                                                                                                                                                                                                                                 |

## Checks

- `pnpm --filter @archipelago/shared build` then `pnpm --filter @archipelago/api lint`, `typecheck`, `test`.
- `pnpm db:up`; `pnpm --filter @archipelago/api test:int` and, after it, `test:e2e` (serially).
- `pnpm --filter @archipelago/api openapi:generate` leaves no diff beyond the new path and schema;
  `pnpm format:check` on changed files.
