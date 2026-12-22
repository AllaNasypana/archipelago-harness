---
artifact_type: specification
story: US-06-03-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-12-15T17:26:52Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-06/US-06-03-api/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-03-api/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-03-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-02-api/spec.md, version: 2 }
feedback:
  - { at: 2026-12-15T17:26:00Z, from: SPEC_REVIEW, key: changes_required }
---

# US-06-03-api — Read the plan of a week

## Summary

Two protected reads in `focus`, no write and no migration. `GET /focus/plans/{week}` answers `200`
with the week, its timezone and the Current version of its plan, or `plan: null` for No Confirmed
Plan; each Goal row carries the stored allocation and the Goal's live name and state. `GET
/focus/eligible-goals` lists the Goals that can newly join a plan. `POST /focus/plans/{week}`
(US-06-02-api) switches to the read's DTO (D-06-12, D-06-13).

## Acceptance criteria

- **AC-1** Given a week of the caller's Workspace without a confirmed plan (past, current or
  future, any Monday), when I `GET /focus/plans/{week}`, then `200` `{ weekStart, timeZone, plan:
null }` with `Cache-Control: no-store`; no plan, version, week row or position row is created,
  and no Original Plan exists. _(WF-AC-29, 30; BR-020; epic §2.2 23, §4.4, WF-12; D-06-13; C1; R1,
  R2)_
- **AC-2** Given a confirmed plan, then `plan` is its Current version: `version`, `originalVersion`
  (1; the Current is also the Original when `version` = 1), `confirmedAt` (ISO UTC, ms, `Z`),
  `goals` in plan (position) order with the stored `plannedAttention`, `totalPlannedAttention`,
  `unallocated`, `needsReview`; `timeZone` is the week's IANA zone. Given a plan of version 2 or
  more whose Current version drops a Goal that an earlier version had, then that Goal is not in
  `goals`. The `201` of `POST /focus/plans/{week}` has this same body, with `plan` present.
  _(WF-AC-10, 14; BR-019, BR-020 D41; FR-028, FR-030; epic §3, §4.3; ADR-006, ADR-020; D-06-11,
  D-06-12, D-06-13; C1, R4, R5, R7)_
- **AC-3** Given a Focus Goal that is now Completed, archived, or of an archived Project, when I
  read the plan, then its row has `completed`, `archived` and `project.archived` read live with
  `name` and `project { id, name }`, while `plannedAttention` stays the stored one and the plan is
  unchanged. _(GOAL-AC-31, 32; PRJ-AC-027; BR-022; D-02-03, D-03-05, D-06-03; C2, R6)_
- **AC-4** Given my Goals, when I `GET /focus/eligible-goals`, then only Active, non-archived Goals
  of Active Projects are listed as `{ goalId, name, priority, project { id, name, priority } }`,
  ordered by Goal `priority`, then `name` (`uk-x-icu`), then `goalId`, as `Page` (`items`,
  `nextCursor`), `limit` 1–100 default 100, with `Cache-Control: no-store`; a Goal already in the
  week's plan is not excluded. _(WF-AC-05; BR-022; ADR-013, ADR-018; C3, A1, R12)_
- **AC-5** Given another Workspace has a plan for the same Monday or has Goals, then the plan read
  answers `plan: null` for my week and the eligible list holds none of its Goals; no `403`. _(NFR-002;
  ADR-011; R3)_
- **AC-6** Given no or an invalid session, then `401` (`session_invalid` / `session_expired`) on
  both reads. Given an invalid `week` (`calendar_date` or `monday`), then `400 validation_failed`
  with `fieldErrors` `{ week: [code] }`; given a `limit` outside 1–100 or not an integer, or a
  malformed `cursor`, then `400 validation_failed` with `limit` (`is_int` / `min` / `max`) or
  `cursor` (`invalid_cursor`). _(NFR-002; ADR-013; pattern 08; R10)_

## Out of scope

Each Sources quote not met here, and why:

- Version History, a selected historical version, new versions, Save Changes, the order-only
  save (BR-020 "each substantive Save Changes", D41 writes, FR-030, epic §4.3 first/third
  bullets, README "History"): US-06-07-api, US-06-10-api. The read serves the Current only.
- Refusals of BR-020 D40 (range), BR-022 "newly added must be Active", epic §4.1, §8: US-06-04-api;
  this story only reads.
- Expected Attention and priorities on plan rows (epic §3 Order, README Confirmed view): US-06-05-api.
  No computed warning flag; the web derives the badge from `completed`, `archived` and
  `project.archived` (C2).
- `finalized`, `kind`, `plannable` of the week: `GET /focus/planning-state` (US-06-01-api; R9).
- The Goals List stays as EPIC-03 defined it (C3). No change to BR-009, BR-010, FR-020, ADR-012
  `version` writes; ADR-014 week boundaries are not computed here beyond `weekOf`.
- PRJ-BR-017 behavior of archive and restore: delivered by their stories; here shown only live.
- `module-map.md`, `api-patterns.md`: updated at acceptance.

## Design — api

### Endpoints

| Method | Path                           | Auth                                  | Success                                 |
| ------ | ------------------------------ | ------------------------------------- | --------------------------------------- |
| GET    | `/api/v1/focus/plans/{week}`   | `SessionGuard`, `@CurrentPrincipal()` | `200` `WeeklyPlanResponseDto`           |
| GET    | `/api/v1/focus/eligible-goals` | same                                  | `200` `EligibleGoalPageResponseDto`     |
| POST   | `/api/v1/focus/plans/{week}`   | unchanged                             | `201` `WeeklyPlanResponseDto` (changed) |

- In `FocusController`; `@Header('Cache-Control', 'no-store')` and the `NO_STORE` response header
  as `getWeekPlanningState`. `operationId`: `getWeeklyPlan`, `listEligibleGoals`. `@ApiOkResponse`,
  `@ApiBadRequestResponse`, `@ApiUnauthorizedResponse` with `type: ApiErrorBody`.
- The client is regenerated (`pnpm --filter @archipelago/api openapi:generate`), never edited.

### Request DTOs (`focus/presentation/`)

- Plan read: `WeeklyPlanParamsDto` unchanged (`week`: `calendar_date`, `monday`; R10). No query.
- `EligibleGoalsQueryDto` (`eligible-goals.query.dto.ts`), as `ListGoalsQueryDto`: `limit`
  `@Transform(digitsToNumber) @IsOptional @IsInt @Min(1) @Max(100)` (default 100 applied in the
  controller); `cursor` `@IsOptional @IsEligibleGoalCursor()` (registered as `invalidCursor`,
  `eligible-goal-cursor.validator.ts`, pattern 10). Global whitelist pipe unchanged.

### Response DTOs (`focus/presentation/`)

`WeeklyPlanResponseDto` (`weekly-plan.response.dto.ts`, reshaped; D-06-12 may extend):

| Field       | Type / note                                                                  |
| ----------- | ---------------------------------------------------------------------------- |
| `weekStart` | `YYYY-MM-DD`, the Monday                                                     |
| `timeZone`  | IANA, the week's (`WeekCalendar.weekOf`), also when `plan` is null (ADR-020) |
| `plan`      | `WeeklyPlanVersionResponseDto` or `null`; required, nullable (see below)     |

`plan` is the first nullable class property: `@ApiProperty({ type: () =>
WeeklyPlanVersionResponseDto, nullable: true })`, which `@nestjs/swagger` emits as `nullable: true`
beside `allOf: [{ $ref }]` (`schema-object-factory.js`), not as a bare `$ref` (OAS 3.0 ignores
its siblings). The openapi e2e proves the emitted form; the plan may pick another decorator form
that passes it.

`WeeklyPlanVersionResponseDto`: `version` int (the plan's Current number, ADR-012); `originalVersion`
int (1, BR-020); `confirmedAt` ISO UTC string; `goals` `WeeklyPlanGoalResponseDto[]` in plan order;
`totalPlannedAttention`, `unallocated` int; `needsReview` boolean (derived, not stored).

`WeeklyPlanGoalResponseDto`: `goalId` uuid; `plannedAttention` int 1–100 (stored); `name` string
(live); `completed`, `archived` boolean (live); `project` `WeeklyPlanProjectResponseDto`
`{ id uuid, name string, archived boolean }` (live). No priority, no row IDs, no warning flag, no Prisma types (C2).

`EligibleGoalResponseDto` (`eligible-goal.response.dto.ts`): `goalId` uuid, `name`, `priority`
(`P1`–`P3`, `Priority`), `project` `EligibleGoalProjectResponseDto` `{ id, name, priority }`. `EligibleGoalPageResponseDto extends
pageOf(EligibleGoalResponseDto, 'EligibleGoalPageResponseDto')` (pattern 10).

### Errors

| Status | Code                                 | When                        |
| ------ | ------------------------------------ | --------------------------- |
| 400    | `validation_failed`                  | AC-6, `fieldErrors` per DTO |
| 401    | `session_invalid`, `session_expired` | AC-6, `SessionGuard`        |

No `403` or `404` on either read: a week is not a resource by ID and a list never answers `403`
(ADR-011; R3). A Goal or Project missing for a stored plan row is an invariant breach (FK
`RESTRICT`): plain `Error`, `500`, as `summariesOf`. `POST` errors unchanged (US-06-02-api).

### Authorization

`principal.userId` → `CallerWorkspace.of(userId, tx)` (ADR-011, pattern 08); no Workspace ID from
path, query or body. The plan read filters `weekly_plans` by `workspace_id`; `summariesOf` and the
eligible read take the caller's Workspace.

### Domain rules and module ownership

**`focus`** owns the plan read (BR-019, BR-020, D41; ADR-014 week via `weeks`). Adds:

- `application/weekly-plan-repository.ts` (port): `findCurrent({ workspaceId, weekStart }, tx):
Promise<StoredPlan | null>`: the plan's Current version (`weekly_plans.version` = version
  number), its Goals joined to their `weekly_plan_goal_positions` row, `ORDER BY position`; `null`
  without a plan (R4). One statement, so the read is consistent; raw SQL with `week_start` as text
  (pattern 06). Writes nothing and never calls `assertOpen` (R1).
- `application/weekly-plan-assembler.ts`: `WeeklyPlanAssembler.assemble({ caller, weekStart,
stored }, tx): Promise<WeeklyPlanRead>` where `WeeklyPlanRead` = `{ weekStart, timeZone, plan:
{ version, confirmedAt: Date, goals: PlanGoalRow[], …planTotalsOf } | null }` (replaces
  `ConfirmedPlan`). It reads `WeekCalendar.weekOf(workspaceId, weekStart, tx)` for the zone, then
  `GoalReferences.summariesOf({ goalIds, caller }, tx)` (skipped for `null`), and merges live
  `name`, `completed`, `archived`, `project` into each stored row (R6). `originalVersion` is
  added in the DTO mapper (always 1, R7).
- `application/get-weekly-plan.ts`: `GetWeeklyPlan.execute({ userId, week })`, one
  `UnitOfWork.run`: `CallerWorkspace.of`, `findCurrent`, `assemble`.
- `application/confirm-first-plan.ts` changes: after `createFirst` it returns
  `assemble({ caller, weekStart: week, stored }, tx)` (same transaction, no new lock: lock order
  of US-06-02-api AC unchanged); injects `WeeklyPlanAssembler`.
- `application/list-eligible-goals.ts`: `ListEligibleGoals.execute({ userId, limit, after })`, one
  `UnitOfWork.run`: `CallerWorkspace.of`, `GoalReferences.eligibleForPlan({ caller, take: limit +
1, after }, tx)`; slices `limit`; `nextCursor` = tuple of the last kept item when a row follows
  (ADR-013, pattern 10).
- `application/eligible-goal-cursor.ts`: `[priority 1–3, stored name, id]` format and
  `parseEligibleGoalCursor` (whole-shape check as `goal-cursor.ts`; `focus` keeps its own copy,
  it does not import `goals` internals).
- `focus.module.ts`: provides `WeeklyPlanAssembler` (`WeekCalendar`, `GoalReferences`),
  `GetWeeklyPlan`, `ListEligibleGoals`; `ConfirmFirstPlan` gains the assembler. `WeeklyPlanResponseDto.from`
  takes `WeeklyPlanRead`.

**`goals`** adds one contract method (`goals/contracts/index.ts` exports the new type); the rule
"Active, non-archived Goal of an Active Project" is BR-022, read here, not lifecycle logic:

- `GoalReferences.eligibleForPlan({ caller, take, after }, tx): Promise<EligibleGoal[]>` with
  `EligibleGoal` = `{ goalId, name, priority, project: { id, name, priority } }`. It asks
  `ProjectReferences.activeOf({ caller }, tx)` for the caller's Active Projects, returns `[]`
  when none, then `GoalRepository.eligibleIn({ workspaceId, projectIds, after, take }, tx)`, and
  attaches each Goal's Project. No lock (read only; a concurrent archive is seen by the next read).
- `GoalRepository.eligibleIn`: `$queryRaw` with `Prisma.sql`:
  `workspace_id = … AND project_id = ANY(…::uuid[]) AND status = 'active' AND archived_at IS NULL`,
  keyset on `(priority, name COLLATE "uk-x-icu", id)` in the expanded `OR` form, `ORDER BY priority
ASC, name COLLATE "uk-x-icu" ASC, id ASC LIMIT take` (ADR-013, ADR-018, pattern 10).
  `after` = `{ priority: Priority, name, id }`.

**`projects`** adds one contract method: `ProjectReferences.activeOf({ caller }, tx):
Promise<{ id, name, priority }[]>` over `ProjectRepository.findActive(workspaceId, tx)`: `projects`
has no status column, Active is `archived_at IS NULL` (as the list's `active` filter), filtered by
`workspace_id`; unpaged, the Workspace's Projects are bounded.

`weeks`, `workspaces`: unchanged. Dependency direction unchanged: `focus` → `goals` → `projects`,
`focus` → `weeks`, `workspaces` (module map).

### Persistence

None: no model, migration or index change. Reads only the four plan tables of US-06-02-api through
`focus`, and `goals`/`projects` through their own repositories.

### Side effects

None.

### Shared vectors

None: no rule of this story is mirrored by a web form (the query `limit` and `cursor` are
transport-only, tested in the DTO spec).

## Tests (for plan and test stages)

Helpers: `createUserWithWorkspace`, `insertProject` (`project-fixtures.ts`), `insertGoal`
(`goal-fixtures.ts`), `seedGoals`, `planRowsOf` (`weekly-plan-fixtures.ts`), `weekCaller`
(`week-e2e.ts`), `FakeClock`, `goal-references-fakes.ts`. A plan is seeded through
`ConfirmFirstPlan` or `PrismaWeeklyPlanRepository.createFirst`.

- **unit** `focus/application/get-weekly-plan.spec.ts` (fakes): `findCurrent` `null` →
  `plan: null` with the zone, `summariesOf` not called, nothing written; a stored plan → rows
  merged with live summaries, stored `plannedAttention` kept, totals from `planTotalsOf`
  (`[40,30,20]` → 90/10/true, `[100]` → 100/0/false); the Workspace of `CallerWorkspace` reaches
  `findCurrent` and `summariesOf`. _AC-1, AC-2, AC-3, AC-5_
- **unit** `focus/application/confirm-first-plan.spec.ts` (existing, changed): returns the
  assembled `WeeklyPlanRead`; call order unchanged up to `createFirst`, then the assembler. _AC-2_
- **unit** `focus/application/list-eligible-goals.spec.ts`: `take = limit + 1`; one row beyond
  → `nextCursor` of the last kept item, none → `null`; `[]` → empty page. _AC-4_
- **unit** `focus/application/eligible-goal-cursor.spec.ts`: round trip; rejects a wrong length,
  priority 0/4/non-integer, control character in name, non-UUID id. _AC-6_
- **unit** `focus/presentation/eligible-goals.query.dto.spec.ts`: `limit` `1`/`100` pass;
  `0`, `101`, `1.5`, `abc` fail on `limit`; bad `cursor` → `invalid_cursor`. _AC-6_
- **unit** `focus/presentation/weekly-plan.response.dto.spec.ts`: `from` maps `plan: null`; a plan
  maps `confirmedAt` to ISO with ms, `originalVersion` 1, no extra keys. _AC-1, AC-2_
- **unit** `goals/application/goal-references.spec.ts` (existing, extended): `eligibleForPlan`
  asks `activeOf`, returns `[]` without a repository call when there is no Active Project, passes
  the IDs and `after`, attaches each Project. _AC-4_
- **unit** `projects/application/project-references.spec.ts` (existing, extended): `activeOf`
  passes the caller's Workspace and returns `{ id, name, priority }`. _AC-4, AC-5_
- **int** `focus/infrastructure/prisma-weekly-plan-repository.int-spec.ts` (existing, extended):
  `findCurrent` for Goals confirmed `[c, a, b]` returns `week_start` text, version, `confirmed_at`
  and Goals in `c, a, b`; a week without a plan → `null`; another Workspace's plan for the same
  Monday is not returned; a version 2 inserted by SQL that drops a Goal returns only that
  version's Goals, with the stored allocations. _AC-1, AC-2, AC-5_
- **int** `focus/application/confirm-first-plan.int-spec.ts` (existing, changed): the `beforeEach`
  builds `ConfirmFirstPlan` with a `WeeklyPlanAssembler` over the real `WeekCalendar` and
  `GoalReferences`. "stores the plan, takes the week lock and answers the totals" expects the
  `WeeklyPlanRead` (`weekStart`, `timeZone` `UTC`, `plan` with `version` 1, `confirmedAt`, Goals
  `c, a, b` each with its live `name`, `completed`/`archived` false and `project`, totals). "does
  not refuse an archived Goal or a Goal of an archived Project" expects `plan.version` 1 and the
  row's `archived` and `project.archived` true. Every other case is kept as is. _AC-2, AC-3_
- **int** `focus/application/get-weekly-plan.int-spec.ts`: a plan whose Goal is Completed, one
  archived, one under an archived Project (set by SQL): live flags, stored allocations, plan rows
  unchanged; a week without a plan → `plan: null` and the four plan tables and `weeks` unchanged
  after the read, for a past, the current and a far-future Monday. _AC-1, AC-3_
- **int** `goals/infrastructure/prisma-goal-repository.eligible.int-spec.ts`: Active and archived
  and Completed Goals, a Goal of an unlisted Project, a Goal of another Workspace → only the
  eligible; order (priority, name with `uk-x-icu`, id); keyset page 1/2 equals the unpaged read.
  _AC-4, AC-5_
- **int** `projects/infrastructure/prisma-project-repository.find-active.int-spec.ts`: Active
  Projects of the Workspace only, with priority; archived and foreign excluded. _AC-4, AC-5_
- **int** `goals/application/goal-references.int-spec.ts` (existing, extended): `eligibleForPlan`
  end to end with an archived Project. _AC-4_
- **e2e** `test/focus-plan-read.e2e-spec.ts`: `GET /focus/plans/{week}` `200` with exact keys for
  no plan (`plan: null`, `timeZone`, `Cache-Control: no-store`, tables unchanged) and for a
  confirmed plan (Goals in `[c, a, b]` order, live names, flags, totals); a Completed, an archived
  and an archived-Project Goal; a caller made by `weekCaller` with one `Europe/Kyiv` entry gets
  `timeZone` `Europe/Kyiv`, with and without a plan; another Workspace's plan for the same Monday
  → `plan: null`; `401`; `400` `week` codes. `GET /focus/eligible-goals`: `200` with
  `Cache-Control: no-store`; only eligible, order, `Page` shape, `limit` and `cursor` paging, a
  Goal in the plan still listed, a user of another Workspace gets an empty list, `401`, `400` for
  `limit` and `cursor`. _AC-1..AC-6_
- **e2e** `test/focus-plans.e2e-spec.ts` (existing, changed): the `201` expectations use the
  new body (`KEYS` become `plan`, `timeZone`, `weekStart`; the plan keys and the row keys with
  names and flags move under them); the other cases stay. _AC-2_
- **e2e** `test/openapi.e2e-spec.ts` (existing, changed and extended); the drift check stays:
  - "describes confirming the first plan of a week" (changed): `201` still
    `WeeklyPlanResponseDto`; its sorted `required` becomes `plan`, `timeZone`, `weekStart`;
    `WeeklyPlanVersionResponseDto` required = `confirmedAt`, `goals`, `needsReview`,
    `originalVersion`, `totalPlannedAttention`, `unallocated`, `version`;
    `WeeklyPlanGoalResponseDto` required = `archived`, `completed`, `goalId`, `name`,
    `plannedAttention`, `project`; `WeeklyPlanProjectResponseDto` required = `archived`, `id`,
    `name`.
  - `WeeklyPlanResponseDto.properties.plan` has `nullable: true` and refers to
    `#/components/schemas/WeeklyPlanVersionResponseDto` (through `allOf` or `$ref` beside it).
    _AC-1 (F3)_
  - `getWeeklyPlan`: GET `/api/v1/focus/plans/{week}`, parameters exactly `week` in path,
    required; `200` → `WeeklyPlanResponseDto` with the `Cache-Control` `no-store` header; `400`,
    `401` → `ApiError`.
  - `listEligibleGoals`: GET `/api/v1/focus/eligible-goals`, query `limit` and `cursor`, both
    optional; `200` → `EligibleGoalPageResponseDto` with the `no-store` header; `400`, `401` →
    `ApiError`; `EligibleGoalResponseDto` required = `goalId`, `name`, `priority`, `project`;
    `EligibleGoalProjectResponseDto` required = `id`, `name`, `priority`.
    _contract, AC-4, AC-6_

## Open points

- `version` is under `plan`, so No Confirmed Plan carries no number; the web sends `0` as the
  write's `version` (ADR-012 "One name", D-06-09) when `plan` is `null`. No top-level `version` is
  added (clarification D-06-13 fixes the shape). For the human at HUMAN_SPEC_APPROVAL: a
  top-level `version` (`0` without a plan) is the alternative (spec-review F6).
- The eligible read takes no lock: an archive between `activeOf` and the Goal query can show one
  stale row; the later write is refused by US-06-04-api. Acceptable for a read.
- `eligibleForPlan` passes the Active Project IDs as an array; the Workspace's Projects are few
  (no Project limit is set, but the Projects List is paged at 50 for display only). If a
  Workspace outgrows an array parameter, a keyset by Project is the follow-up.
- Pattern index entries (reads of a plan, the `eligibleForPlan` contract) are added at
  acceptance.

## Feedback addressed

| Finding           | Change                                                                                                                           |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| F1 (blocking)     | Tests list `confirm-first-plan.int-spec.ts` as changed: assembler in the constructor, the two cases expect `WeeklyPlanRead`.     |
| F2 (blocking)     | openapi row states the changed `required` sets, the nested schemas (now named) and the `getWeeklyPlan`, `listEligibleGoals` ops. |
| F3 (blocking)     | Response DTO names the nullable decorator and its emitted form; openapi row asserts `plan` is nullable and refers to the DTO.    |
| F4 (blocking)     | e2e row asserts `Cache-Control: no-store` on `GET /focus/eligible-goals`; the openapi row asserts the header on both reads.      |
| F5 (non-blocking) | `findActive`: Active is `archived_at IS NULL`; no status column.                                                                 |
| F6 (non-blocking) | Kept as D-06-13 fixes it; the alternative is named under Open points for the human.                                              |
| F7 (non-blocking) | e2e row adds a `weekCaller` with a `Europe/Kyiv` entry expecting that `timeZone`, with and without a plan.                       |
