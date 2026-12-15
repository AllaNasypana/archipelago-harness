---
artifact_type: implementation_plan
story: US-06-05-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-15T20:30:00Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-06/US-06-05-api/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-05-api/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-05-api/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-05-api/spec-review.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-03-api/spec.md, version: 2 }
---

# US-06-05-api — Plan

## Approach

One read in `focus`, no write, no migration. A pure domain function does the BR-023 arithmetic in
integers (weights ×10, largest remainder, tie to the earlier index). A use case `GetExpectedAttention`
runs in one `UnitOfWork.run`: `CallerWorkspace.of`, `GoalReferences.refOf` per Goal in request
order (ADR-011 `404`/`403`), then one new contract call `GoalReferences.prioritiesOf` that reads
the Goal and Project priorities in two queries (any state, no lock). The controller maps the result to
`{ items }`. The simplest way: the new contract methods mirror the existing `summariesOf` /
`findSummaries` pair (spec-review F4 kept), and the query DTO mirrors the confirm DTO's array
decorators, so the web maps one error-code set.

## Changes

Order: domain → application → infrastructure → presentation. Paths under `apps/api/src/modules/`.

| #   | File                                                          | What and why                                                                                                                                                                                                                                                                                                           | AC               |
| --- | ------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------- |
| 1   | `focus/domain/expected-attention.ts` (new)                    | `expectedAttentionOf(goals: { projectPriority: Priority; goalPriority: Priority }[]): number[]`. `w = 4·PW(project) + 6·PW(goal)` (P1 3, P2 2, P3 1; local map, not `priorityFromColumn`); `base = floor(100·w/S)`; largest `rem = 100·w mod S` gets the rest, tie to the lower index; `[]` → `[]`. Pure.              | AC-1, AC-2       |
| 2   | `projects/application/project-repository.ts`                  | Port `abstract findPriorities(ids: string[], workspaceId: string, tx): Promise<{ id: string; priority: Priority }[]>`; no archive filter.                                                                                                                                                                              | AC-2             |
| 3   | `projects/infrastructure/prisma-project-repository.ts`        | `findPriorities`: `$queryRaw`, `workspace_id` and `id = ANY(…::uuid[])`, `priorityFromColumn` (as `findActive`).                                                                                                                                                                                                       | AC-2             |
| 4   | `projects/application/project-references.ts`                  | `prioritiesOf(ref: { projectIds: string[]; caller }, tx): Promise<ReadonlyMap<string, Priority>>`; no IDs → `new Map()`, no repository call; missing ID → plain `Error` (as `summariesOf`). Contracts index unchanged.                                                                                                 | AC-2             |
| 5   | `goals/application/goal-repository.ts`                        | Port `abstract prioritiesOf(goalIds: string[], workspaceId: string, tx): Promise<{ id: string; priority: Priority; projectId: string }[]>`; no status or archive filter.                                                                                                                                               | AC-2, AC-5       |
| 6   | `goals/infrastructure/prisma-goal-repository.ts`              | `prioritiesOf`: `$queryRaw` `FROM app.goals WHERE id = ANY(…::uuid[]) AND workspace_id = …`, `priorityFromColumn`.                                                                                                                                                                                                     | AC-2, AC-5       |
| 7   | `goals/application/goal-references.ts`                        | Type `GoalPriorities = { goalPriority: Priority; projectPriority: Priority }`; `prioritiesOf(ref: { goalIds: string[]; caller: Caller }, tx): Promise<ReadonlyMap<string, GoalPriorities>>`: no IDs → `new Map()`; one `ProjectReferences.prioritiesOf` for the distinct Projects; missing Goal → plain `Error`.       | AC-2             |
| 8   | `goals/contracts/index.ts`                                    | Export type `GoalPriorities`.                                                                                                                                                                                                                                                                                          | AC-2             |
| 9   | `focus/application/get-expected-attention.ts` (new)           | `GetExpectedAttention.execute(command: { userId: string; goalIds: string[] }): Promise<{ goalId: string; expectedAttention: number }[]>`: one `UnitOfWork.run`; `CallerWorkspace.of`; `refOf` per ID in order (first failure throws); `prioritiesOf`; `expectedAttentionOf`; request order. No write, lock or `weeks`. | AC-1..AC-5       |
| 10  | `focus/focus.module.ts`                                       | `provide(GetExpectedAttention, [UnitOfWork, CallerWorkspace, GoalReferences])`.                                                                                                                                                                                                                                        | AC-1             |
| 11  | `focus/presentation/expected-attention.query.dto.ts` (new)    | `ExpectedAttentionQueryDto.goalId: string[]` as spec → Request DTO (`@Transform`, `@IsArray @ArrayMinSize @ArrayMaxSize @ArrayUnique @IsUUID({ each })`, `@ApiProperty` with `explode: true`).                                                                                                                         | AC-4             |
| 12  | `focus/presentation/expected-attention.response.dto.ts` (new) | `ExpectedAttentionItemResponseDto { goalId; expectedAttention }`, `ExpectedAttentionResponseDto { items }` with `static from(items)`; `expectedAttention` `type: 'integer'`; no extra keys.                                                                                                                            | AC-1, AC-2       |
| 13  | `focus/presentation/focus.controller.ts`                      | `@Get('expected-attention') getExpectedAttention(principal, @Query() query)`: `SessionGuard`, `no-store`, `NO_STORE`, Ok/BadRequest/Unauthorized/Forbidden/NotFound decorators; `try`/`throw toApiError(error)`; inject the use case.                                                                                  | AC-1, AC-4..AC-6 |
| 14  | `packages/api-client`                                         | Regenerate (`pnpm --filter @archipelago/api openapi:generate`), never edited.                                                                                                                                                                                                                                          | contract         |

## Impact

- No behavior change to `summariesOf`, `eligibleForPlan`, the plan read or the confirm; the plan
  read still carries no priority (F4 kept).
- `GoalRepository` and `ProjectRepository` gain an abstract method, so every fake that extends them
  needs a one-line `prioritiesOf` / `findPriorities` stub that rejects `unused`, as `eligibleIn`
  and `findActive` already do. Setup only, no expectation changes: goals
  `test/support/goal-references-fakes.ts` (a real fake: serves `priorityRows`),
  `goal-transition-unit.ts`, `goal-status-unit.ts`, and the `FakeGoalRepository` in
  `update-goal-progress`, `update-goal`, `create-goal`, `list-goal-progress-events`, `get-goal`,
  `count-goals-by-project`, `list-goals` specs; projects: `archive-project`, `restore-project`,
  `update-project`, `list-projects`, `create-project`, `get-project` and `project-references`
  specs.
- `ReferencesOptions` in `goal-references-fakes.ts` gains `priorityRows` and `projectPriorities` so the fake
  `ProjectReferences.prioritiesOf` can answer; existing options unchanged.
- The `focus` module imports no new module; dependency `focus` → `goals` → `projects` is unchanged.
- No migration, no outbox, no log line beyond `assertWorkspaceResource`'s `warn`.

## Patterns

| §                       | Topic                                         | How the plan follows it (Changes #)                                                                                                        |
| ----------------------- | --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| 01 Unit of Work         | one read transaction                          | `GetExpectedAttention` runs all reads in one `UnitOfWork.run(tx)`; contracts take `tx`: #9, #7                                             |
| 03 Tests                | levels, DB                                    | unit without DB; int for the adapters and the use case on real PostgreSQL; e2e for HTTP, run `test:int` and `test:e2e` one after the other |
| 07 HTTP errors          | `toApiError`                                  | the existing mapping gives `404 goal_not_found` / `403 forbidden`; `400` from the global pipe; no new code: #13                            |
| 08 Authentication       | `SessionGuard`, Workspace from the principal  | `@CurrentPrincipal()` → `CallerWorkspace.of`; no Workspace ID in the query: #9, #13                                                        |
| 10 Lists                | bounded aggregate                             | `{ items }` with no cursor, as `GET /goals/counts`: #12                                                                                    |
| api-patterns (boundary) | contracts only                                | `focus` imports `goals/contracts` only; `GoalReferences` calls `ProjectReferences`, no repository of another module: #7, #9                |
| Raw SQL (pattern 06)    | `$queryRaw`, `::uuid[]`, `priorityFromColumn` | as `summariesOf` and `findActive`: #3, #6                                                                                                  |

## Migration (api `app`)

None: no model, column or index change. `app.goals` and `app.projects` are read by primary key and
`workspace_id`.

## Decisions

- **No new library.** `class-validator` / `class-transformer` decorators already in use; no
  parser or rounding library, integer arithmetic only (R10, A1).
- **Two narrow `prioritiesOf` contract methods** over adding `priority` to the summaries (spec-review
  F4, owner's choice in the spec): leaves US-06-03-api's read untouched.
- **Query array.** One DTO property with `@Transform`; Express 5 `simple` parser sends one `goalId` as
  a string, several as an array. `@ApiProperty({ explode: true })` first; if the generated document
  does not carry `explode` (absent is the OAS default `true`, accepted by the openapi test), keep it
  absent, and only if the array form is not emitted use `@ApiQuery({ name: 'goalId', isArray: true })`
  on the handler. Never comma-joined.
- **Range.** The response keeps `integer` with no `minimum`/`maximum` (review F6): the real minimum
  is 7 and no AC needs it.
- No ADR needed: no new convention, only existing ADR-008, -011 and pattern 10.

## AC → test matrix

Paths under `apps/api/`; TEST_FIRST writes them.

- **AC-1, AC-2 · unit** `src/modules/focus/domain/expected-attention.spec.ts`: BR-023 example `50, 23, 27`; one Goal of any pair `100`; three equal `34, 33, 33`; `(P1,P1),(P1,P1),(P3,P3)` `43, 43, 14`; five equal `20`; sweep of 9 Goal kinds over 1–5 Goals: integer, sum 100, each ≥ 1; reversed order moves only ties; `[]`.
- **AC-1, AC-5 · unit** `src/modules/focus/application/get-expected-attention.spec.ts`: Workspace reaches `refOf` and `prioritiesOf`; `refOf` per ID in order before `prioritiesOf`; `404` / `403` stops the read (first failing ID wins, `prioritiesOf` not called); request order; no write call.
- **AC-4 · unit** `src/modules/focus/presentation/expected-attention.query.dto.spec.ts`: lone UUID → one-item array; lone upper-case → lower-case; 5 pass; array lower-cased, repeat in other case `array_unique`; no key `is_array`; `[]` `array_min_size`; 6 `array_max_size`; `not-a-uuid` `is_uuid`; object `is_array`; `fieldErrors` keys `['goalId']`, `toContain`.
- **AC-1, AC-2 · unit** `src/modules/focus/presentation/expected-attention.response.dto.spec.ts`: `from` keeps order, no extra keys.
- **AC-2 · unit** `src/modules/goals/application/goal-references.spec.ts` (existing, extended): both priorities per Goal; one `ProjectReferences.prioritiesOf` for distinct Projects; no IDs → empty Map, no repository call; missing Goal throws.
- **AC-2 · unit** `src/modules/projects/application/project-references.spec.ts` (existing, extended): caller's Workspace passed; map by ID; empty IDs no call; missing Project throws.
- **AC-2, AC-5 · int** `src/modules/goals/infrastructure/prisma-goal-repository.priorities.int-spec.ts`: Completed, archived, Active Goal returned with `projectId`; foreign and unknown IDs absent.
- **AC-2 · int** `src/modules/projects/infrastructure/prisma-project-repository.priorities.int-spec.ts`: archived Project's priority returned; foreign absent.
- **AC-2, AC-3, AC-5 · int** `src/modules/focus/application/get-expected-attention.int-spec.ts`: archived-Project, archived and Completed Goals counted; plan confirmed by `ConfirmFirstPlan`, priorities changed by SQL, Expected moves, the four plan tables equal after the read; unknown Goal `404`; foreign Goal `403` with one `warn`.
- **AC-1..AC-6 · e2e** `test/focus-expected-attention.e2e-spec.ts`: `200` exact keys and `no-store` for the BR-023 example and reversed `27, 23, 50`; one `goalId` `100`; upper-case `goalId` lower-cased; priority change after a confirmed plan moves Expected while `GET /focus/plans/{week}` is equal; archived-Project Goal counts; `400` no key `is_array`, 6 `array_max_size`, repeat in other case `array_unique`, bad UUID `is_uuid`; `401`; `403`; `404`.
- **contract, AC-4 · e2e** `test/openapi.e2e-spec.ts` (existing, extended; drift check stays): `getExpectedAttention` GET `/api/v1/focus/expected-attention`; query `goalId` required, uuid-string array, `minItems` 1, `maxItems` 5, `explode` true or absent; `200` → `ExpectedAttentionResponseDto` with `no-store`; `400`, `401`, `403`, `404` → `ApiError`; required sets of both DTOs.

## Checks

Beyond the baseline (`pnpm turbo run lint typecheck test --filter=@archipelago/api`):

- `pnpm --filter @archipelago/api test:int`, then `pnpm --filter @archipelago/api test:e2e` (one after the other).
- `pnpm --filter @archipelago/api openapi:generate`, then `git diff --stat packages/api-client` shows only the new operation and schemas.
- `node scripts/pattern-check.mjs --gate`.
