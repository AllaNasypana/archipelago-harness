---
artifact_type: specification
story: US-06-02-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-12-15T14:43:55Z
produced_by: spec-writer
risk: high
inputs:
  - { path: docs/stories/epic-06/US-06-02-api/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-02-api/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-02-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-01-api/spec.md, version: 2 }
feedback:
  - { at: 2026-12-15T14:43:18Z, from: SPEC_REVIEW, key: changes_required }
---

# US-06-02-api — Confirm the first plan of a week

## Summary

A new protected write, `POST /api/v1/focus/plans/{week}`, stores the first confirmed plan of a
week of the caller's Workspace: version 1, both the Original and the Current Plan, with 1–5
distinct Goals, their integer Planned Attention and the order given (BR-019, BR-020, D41). One
transaction takes the week lock, then the Projects and Goals `FOR SHARE` through the `goals`
contract, then inserts. A second first plan is `409 stale_write` (D-06-09). `focus` gains four
plan tables, `goals` one locking contract method, `packages/shared` one vector set.

## Acceptance criteria

- **AC-1** Given a Monday `W` with no plan in the caller's Workspace and 1–5 distinct Goals of
  that Workspace, each with an integer `plannedAttention` 1–100 and a total ≤ 100, when I
  `POST /focus/plans/W` with `version: 0`, then `201` with exactly the Response DTO keys:
  `weekStart` `W`, `version` 1, `originalVersion` 1, `confirmedAt` = the `Clock` time (ISO UTC,
  ms, `Z`), `goals` in request order (`goalId`, `plannedAttention`), `totalPlannedAttention`,
  `unallocated`, `needsReview`. Stored: one plan (`version` 1), one version (number 1,
  `confirmed_at` = that time), one version-Goal row per Goal with its allocation, one position
  row per Goal (1…n in request order). Request order is kept even when it is not ascending
  `goalId` order: Goals `a < b < c` sent as `[c, a, b]` come back and are positioned `c` 1, `a` 2,
  `b` 3. _(WF-AC-04, 06, 07, 11; BR-019, BR-020, D41; FR-028;
  epic §4.1, §2.2 13; D-06-09, D-06-11, D-06-12; R6)_
- **AC-2** Given a body that breaks a BR-019 shape rule — 0 or more than 5 Goals, one Goal twice
  (also in another letter case), a `plannedAttention` missing, not an integer, 0, negative or
  above 100, a total above 100 — or a `version` other than `0`, then `400 validation_failed`
  whose `fieldErrors` hold the code of each broken rule under its path (Request DTOs), and no row
  is written in any of the four tables. The number and list rules are the shared set
  `weeklyPlanVectors`, iterated by the DTO spec (ADR-004). _(WF-AC-04, 06, 07, 08; epic §4.1,
  §9; D-06-09, D-06-10; R10)_
- **AC-3** Given a valid plan with a total below 100 (40+30+20), then it is stored as in AC-1 and
  the response has `totalPlannedAttention` 90, `unallocated` 10, `needsReview` true; with a total
  of 100: `unallocated` 0, `needsReview` false. Needs Review is not stored. _(WF-AC-09, 10;
  BR-019; epic §2.2 28, WF-06; R2)_
- **AC-4** Given the week already has a plan (another tab confirmed first), when I confirm with
  `version: 0`, then `409 stale_write` (no `fieldErrors`) and the stored plan, version, version
  Goals and positions are unchanged; given two first confirms of one week at once, exactly one
  gets `201`, the other `409 stale_write`, and one plan with one version 1 is stored; repeating a
  confirm that succeeded is `409 stale_write`, never a second version 1. Only a plan of the
  caller's Workspace counts: when Workspace A has a plan for `W`, user B confirms `W` with
  `version: 0` → `201`, and A's plan, version, version-Goal and position rows are unchanged.
  _(NFR-002, NFR-003; ADR-011, ADR-012 Refusal, One name; ADR-016 §1; epic §4.3, §8; D-06-09;
  R9)_
- **AC-5** Given a `goalId` that does not exist, then `404 goal_not_found`; given a Goal of
  another Workspace, then `403 forbidden` (no detail); with several such Goals, the first in
  request order decides; in each case nothing is stored. _(NFR-002; ADR-011; C2; R12)_
- **AC-6** Given no or an invalid session, then `401` (`session_invalid` / `session_expired`) and
  nothing is stored. Given an invalid `week` path value, then `400 validation_failed` with
  `fieldErrors` exactly `{ week: ['calendar_date'] }` (not a `YYYY-MM-DD` date, or above
  `9999-12-20`) or `{ week: ['monday'] }` (a non-Monday date). _(NFR-002; pattern 08; R11;
  US-06-01-api AC-2)_

## Out of scope

Each Sources quote not met here, and why:

- BR-020 "current and future weeks", "no retrospective Original Plan", BR-020 D40, FR-028 D40,
  D-06-08 range: C1 — US-06-04-api adds the range refusal (`PlanningRange`) and its code; here a
  past or far week is stored (A1).
- BR-022, epic §2.1 5, §4.1 "Active in an Active Project", §8 "Validate eligibility": C1 —
  US-06-04-api; here an archived or Completed Goal, or an archived Project, is not refused.
- BR-029: the lock is taken (`assertOpen`); `WeekFinalizedError` stays unmapped (`500`) until
  US-06-04-api (A1).
- BR-020 "each substantive Save Changes", D41 "new order alone", ADR-012 Write
  `UPDATE … version + 1`: US-06-07-api. README "Where the order lives": met for Confirm (the order
  is saved with it, in the position rows); the order-only save is US-06-07-api.
- FR-028 and §4.1 drag/keyboard order and carried draft, §2.2 14, WF-01 4–5, §9 inline errors and
  recommended UX: web stories; the api stores the order given.
- README "History", D-06-03, §8 EPIC-03 snapshot names, §12 display labels: no names stored (R3);
  reading is US-06-03-api, History US-06-10-api.
- WF-AC-16, epic §3 Draft, Glossary Draft: met by absence — no draft endpoint or table (R1).
- §12 "concurrency error message, retry flow": `409 stale_write` (ADR-012), no retry (pattern 01).
- `module-map.md`, `api-patterns.md`: updated at acceptance (R13).

## Design — api

### Endpoints

| Method | Path                         | Auth                                  | Success                       |
| ------ | ---------------------------- | ------------------------------------- | ----------------------------- |
| POST   | `/api/v1/focus/plans/{week}` | `SessionGuard`, `@CurrentPrincipal()` | `201` `WeeklyPlanResponseDto` |

- In `FocusController`; `@ApiTags('focus')`, `operationId: confirmWeeklyPlan`;
  `@ApiCreatedResponse`, and `@ApiBadRequestResponse`, `@ApiUnauthorizedResponse`,
  `@ApiForbiddenResponse`, `@ApiNotFoundResponse`, `@ApiConflictResponse` (`stale_write`) with
  `type: ApiErrorBody`. The route is this spec's choice (epic §12); the plan read and the later
  save can use the same path.
- Client regenerated (`pnpm --filter @archipelago/api openapi:generate`), never hand-edited.

### Request DTOs (`focus/presentation/`)

`WeeklyPlanParamsDto` (`weekly-plan.params.dto.ts`): `week` with
`@IsCalendarDate({ max: '9999-12-20' })` → `calendar_date` and `@IsMonday()` → `monday`, as
`WeekPlanningStateQueryDto` (a non-date gives `calendar_date` alone).

`ConfirmWeeklyPlanRequestDto` (`confirm-weekly-plan.request.dto.ts`), path in `fieldErrors` →
rules → codes:

- `version`: `@IsInt @Min(0) @Max(0)` → `is_int`, `min`, `max` (only `0`, D-06-09; `1` → `max`).
- `goals`: `@IsArray` → `is_array`; `@ArrayMinSize(1)` → `array_min_size`; `@ArrayMaxSize(5)` →
  `array_max_size`; `@ArrayUnique(goalIdOf)` → `array_unique` (`goalIdOf` returns a string
  `goalId`, else the item itself; null-safe); `@MaxPlannedAttentionTotal()` (`registerDecorator`,
  name `maxTotal`) → `max_total` when the sum of the item `plannedAttention` values that pass the
  item rule (integers 1–100) exceeds 100; other values and a non-array are skipped, so `[101]` is
  `max` on the item only; `@ValidateNested({ each: true })` + `@Type(() => PlanGoalDto)`.
- `goals.<i>`: a non-object item (e.g. `null`) → `nested_validation`.
- `goals.<i>.goalId`: `@Transform` lower-cases a string, so `array_unique` matches PostgreSQL
  `uuid` equality (no `500` from the unique index); `@IsUUID()` → `is_uuid` (as
  `CreateContributionRequestDto.goalId`).
- `goals.<i>.plannedAttention`: `@IsInt @Min(1) @Max(100)` → `is_int`, `min`, `max`; a JSON
  string, `null` or absent value has `is_int` among its codes.
- Any other key, also inside an item: `whitelist_validation` (global pipe unchanged).

`PlanGoalDto` lives in the same file. Bounds come from `focus/domain/weekly-plan.ts`, not repeated
literals. No text fields, so no trim or Unicode rule. DTO tests assert, per vector reject, the
exact set of `fieldErrors` keys and that each contains its code; per transport case, only the
named key and the one code it must contain (as `update-goal-progress.request.dto.spec.ts`).

### Response DTO — `WeeklyPlanResponseDto` (`focus/presentation/weekly-plan.response.dto.ts`)

- `weekStart` `YYYY-MM-DD`; `version` integer (current version number, 1 here);
  `originalVersion` integer 1 (BR-020; Q6 answer); `confirmedAt` ISO UTC (current version).
- `goals`: `{ goalId: uuid, plannedAttention: integer }[]`, the current version's Goals in plan
  order (positions).
- `totalPlannedAttention` integer (sum); `unallocated` integer (100 − total); `needsReview`
  boolean (total < 100).

Reused by US-06-03-api (D-06-12). No Prisma types, no names, no row IDs.

### Errors

| Status | Code                                 | When                                                          |
| ------ | ------------------------------------ | ------------------------------------------------------------- |
| 400    | `validation_failed`                  | AC-2, AC-6 with `fieldErrors`; a non-object body without them |
| 401    | `session_invalid`, `session_expired` | AC-6, `SessionGuard`                                          |
| 403    | `forbidden`                          | AC-5, `WorkspaceAccessDeniedError`                            |
| 404    | `goal_not_found`                     | AC-5, `WorkspaceResourceNotFoundError` (type `goal`)          |
| 409    | `stale_write`                        | AC-4: the week has a plan (`0` ≠ current ≥ 1), or a lost race |

Mapped in `focus/presentation` with `ApiErrorException` (pattern 07). `WeekFinalizedError` is not
mapped here (A1).

### Authorization

`SessionGuard` → `principal.userId` → `CallerWorkspace.of(userId, tx)` (ADR-011, pattern 08). Each
`goalId` is resolved through the `goals` contract with that Workspace (`assertWorkspaceResource`,
ADR-011 References). No Workspace ID is read from the path or body.

### Domain rules and module ownership

**`focus`** owns the plan (BR-019, BR-020, D41). Adds:

- `domain/weekly-plan.ts`: `MIN_FOCUS_GOALS` 1, `MAX_FOCUS_GOALS` 5, `MIN_PLANNED_ATTENTION` 1,
  `MAX_PLANNED_ATTENTION` 100, `MAX_TOTAL_PLANNED_ATTENTION` 100;
  `planTotalsOf(allocations: number[]) → { totalPlannedAttention, unallocated, needsReview }`.
- `domain/errors.ts`: `StalePlanWriteError` → `409 stale_write`.
- `application/weekly-plan-repository.ts` (port): `createFirst({ workspaceId, weekStart,
confirmedAt, goals: { goalId, plannedAttention }[] }, tx): Promise<StoredPlan | null>`, `null`
  when the week has a plan; `StoredPlan` = `{ weekStart, version, confirmedAt, goals }`.
- `application/confirm-first-plan.ts`: `ConfirmFirstPlan.execute({ userId, week, goals })`, one
  `UnitOfWork.run`, in this order (C2, C3, ADR-014, pattern 01):
  1. `CallerWorkspace.of` → `workspaceId`;
  2. `GoalReferences.refOf` per Goal in request order (unlocked; the first unknown → `404`, the
     first foreign → `403`; nothing locked or written yet);
  3. `WeekLock.assertOpen(workspaceId, [week], tx)`;
  4. `GoalReferences.lockForPlan({ goals: refs, caller }, tx)`;
  5. `confirmedAt = clock.now()`, `createFirst`; `null` → `StalePlanWriteError`;
  6. return the stored plan with `planTotalsOf` (derived, R2).
- `infrastructure/prisma-weekly-plan-repository.ts`: raw SQL for `week_start` (pattern 06):
  `INSERT INTO app.weekly_plans … ON CONFLICT (workspace_id, week_start) DO NOTHING RETURNING id`;
  no row → `null` (an existing plan or a lost race, R9; no `P2010` catch, no retry, as pattern 01
  `requestId`); then the version (number 1), the version-Goal rows and the position rows
  (`position` = index + 1), all on `tx`.
- `focus.module.ts`: also imports `GoalsModule` (exports `GoalReferences`); provides
  `{ provide: Clock, useClass: SystemClock }` (ADR-006, R6; replaces the US-06-01-api "no
  `Clock`" note), `WeeklyPlanRepository` → the Prisma adapter, `ConfirmFirstPlan`. The `.gitkeep`
  of `infrastructure/` is removed. `focus` → `goals` is in the module map.

**`goals`** adds one contract method (R4; no ownership change, no ADR):

- `GoalReferences.lockForPlan({ goals: GoalRef[], caller }, tx): Promise<void>`: the distinct
  Projects in ascending ID through `ProjectReferences.lockOfChild`, then the Goals in ascending ID
  through `GoalRepository.findForShare` (missing → plain `Error`). No lifecycle or date check
  (C1); it never calls the private `lock()`. `refOf`'s doc comment widens to any Goal reference.

`weeks`, `projects`, `workspaces`: unchanged.

### Persistence (`app` schema; one migration `add_weekly_plans`)

Every table: `id uuid` default `uuidv7()` (ADR-005); `workspace_id uuid NOT NULL` FK →
`workspaces` `RESTRICT` (ADR-011); `@@map` snake_case; a schema-only Workspace back-relation; a
`<table>_bump_workspace_revision` deferred trigger in the same migration (pattern 06, D-05-20).
CHECKs and triggers are hand-written in a `--create-only` migration with a header comment.

- `WeeklyPlan` → `weekly_plans`: `week_start date` (raw SQL only), `version int NOT NULL
DEFAULT 1` (latest version number, ADR-012), `created_at timestamptz(3) DEFAULT now()`; unique
  `(workspace_id, week_start)` `weekly_plans_workspace_id_week_start_key`; unique
  `(id, workspace_id)`; CHECK `weekly_plans_week_start_monday_check` (isodow = 1, as `weeks`);
  CHECK `version >= 1`.
- `WeeklyPlanVersion` → `weekly_plan_versions`: `plan_id`, `number int`, `confirmed_at
timestamptz(3)` (from `Clock`); unique `(plan_id, number)` (epic §8); unique
  `(id, workspace_id)`; FK `(plan_id, workspace_id)` → `weekly_plans(id, workspace_id)`; CHECK
  `number >= 1`.
- `WeeklyPlanVersionGoal` → `weekly_plan_version_goals`: `version_id`, `goal_id`,
  `planned_attention smallint` CHECK 1..100; unique `(version_id, goal_id)` (one Goal per
  version); FK `(version_id, workspace_id)` → versions; FK `(goal_id, workspace_id)` →
  `goals(id, workspace_id)` (R8). These two FKs to `goals` add schema-only back-relations on
  `Goal` (version Goals, positions), as on `Workspace` (pattern 06).
- `WeeklyPlanGoalPosition` → `weekly_plan_goal_positions` (D-06-11): `plan_id`, `goal_id`,
  `position int` CHECK `>= 1`; unique `(plan_id, goal_id)`; FK `(plan_id, workspace_id)` →
  plans; FK `(goal_id, workspace_id)` → goals.

All FKs `ON DELETE RESTRICT`. The total is not stored. No FK to `app.weeks` (owned by `weeks`).

### Side effects

None: no outbox event, no email.

### Shared vectors — `packages/shared/src/validation-vectors/weekly-plan.ts`

`weeklyPlanVectors`, exported from `index.ts`; the header comment names BR-019, WF-AC-04, 06, 07,
epic §4.1, D-06-10, ADR-004. Values and notes only.

- `plannedAttention` (`NumberVectorSet`): accept 1, 2, 50, 99, 100; reject 0, −1, 101, 0.5, 99.5.
- `goals` (`string[]` of placeholder keys; a test maps each key to one UUID): accept `['a']`,
  `['a','b']`, `['a','b','c','d','e']`; reject `[]`, `['a','a']`, `['a','b','a']`,
  `['a','b','c','d','e','f']`.
- `total` (`number[]`, allocations in order): accept `[100]`, `[1]`, `[40,30,20]` (BR-019
  example), `[20,20,20,20,20]`, `[99,1]`; reject `[60,41]`, `[100,1]`, `[34,33,34]`, `[50,50,1]`.

Fillers in the DTO spec: a `goals` vector gives every Goal `plannedAttention` 1 (six Goals stay
under the total); a `plannedAttention` or `total` vector gives every value its own UUID. Transport
cases (string, `null`, absent, non-array, non-object item, non-UUID, letter case, `version`) are
tested beside the DTO, not in the set (as `progress.ts`).

## Tests (for plan and test stages)

Helpers: `createUserWithWorkspace`, `insertProject` (`project-fixtures.ts`), `insertGoal`
(`goal-fixtures.ts`), `insertWeek`, `weekRowsOf` (`week-fixtures.ts`), `weekCaller`
(`week-e2e.ts`), `FakeClock`. `cleanIdentity()` (`identity-fixtures.ts`) gains deletes of the four
tables (positions, version Goals, versions, plans) before `goals` and `weeks`. Run
`pnpm --filter @archipelago/shared build` first (pattern 03). An order test creates three Goals, sorts
their IDs ascending as `a < b < c` (no reliance on insert timing) and sends `[c, a, b]`.

- **unit** `focus/domain/weekly-plan.spec.ts`: `planTotalsOf` `[40,30,20]` → 90/10/true, `[100]`
  → 100/0/false, `[1]`. _AC-1, AC-3_
- **unit** `focus/presentation/confirm-weekly-plan.request.dto.spec.ts`: every
  `weeklyPlanVectors` accept passes; each reject gives exactly its keys, each with its code
  (`plannedAttention` → `goals.0.plannedAttention` `min`/`max`/`is_int`; `goals` →
  `array_min_size`/`array_max_size`/`array_unique`; `total` → `max_total`); transport, key
  contains code: one UUID in two letter cases → `goals` `array_unique`; `"50"`, `null`, absent
  `plannedAttention` → `goals.0.plannedAttention` `is_int`; `goals` absent → `goals` `is_array`;
  item `null` → `goals.0` `nested_validation`; `goalId` `"x"` → `goals.0.goalId` `is_uuid`; extra
  item key `k` → `goals.0.k` `whitelist_validation`; `version` absent, `"0"`, `0.5` → `is_int`,
  `1` → `max`, `-1` → `min`. _AC-2_
- **unit** `focus/presentation/weekly-plan.params.dto.spec.ts`: `2026-03-16` passes;
  `2026-03-17` → `monday`; `2026-3-16`, `9999-12-27` → `calendar_date`. _AC-6_
- **unit** `focus/application/confirm-first-plan.spec.ts` (fakes): call order Workspace →
  `refOf` per Goal in request order → `assertOpen([week])` → `lockForPlan` → `createFirst`; a
  failing `refOf` stops before `assertOpen`; `null` → `StalePlanWriteError`; `confirmedAt` =
  `FakeClock`. _AC-1, AC-4, AC-5_
- **unit** `goals/application/goal-references.spec.ts` (existing, extended): `lockForPlan` locks
  distinct Projects ascending, then Goals ascending; an archived or Completed Goal, and a Goal
  under an archived Project, is not refused (C1). _AC-1_
- **int** `focus/infrastructure/prisma-weekly-plan-repository.int-spec.ts`: the rows of AC-1 for
  Goals sent `[c, a, b]` (`week_start` text, `confirmed_at`, returned `goals` order `c, a, b`,
  `position` per `goal_id` `c` 1, `a` 2, `b` 3); an existing plan → `null`, rows unchanged;
  Workspace A has a plan for `W` → `createFirst` for B's `W` returns version 1, A's rows in the
  four tables unchanged; `createFirst` then a thrown error in the same `run` → the same error,
  zero rows in the four tables. _AC-1, AC-4_
- **int** `focus/application/confirm-first-plan.int-spec.ts`: two concurrent `execute` → one
  result and one `StalePlanWriteError`, one plan and one version; a foreign Goal →
  `WorkspaceAccessDeniedError`, nothing stored (ADR-011 Tests). _AC-4, AC-5_
- **int** `workspaces/infrastructure/workspace-revision-triggers.int-spec.ts` (existing): passes
  with the four tables. _AC-1_
- **e2e** `test/focus-plans.e2e-spec.ts`: `201` exact keys and values for `[40,30,20]` given to
  Goals sent `[c, a, b]` (response `goals` in that order, positions `c` 1, `a` 2, `b` 3) and for
  `[100]`, at a `FakeClock` time, rows stored; `400` bodies for some vectors and `week` values
  (the `week` cases send a valid body, since `@Param()` is validated before `@Body()`), nothing
  stored; `401`; `404 goal_not_found`, `403 forbidden`, order (foreign then unknown → `403`,
  unknown then foreign → `404`), nothing stored; a second confirm → `409 stale_write`, rows
  unchanged; A has a plan for `W`, B confirms `W` with `version: 0` → `201`, A's rows unchanged
  (ADR-011 Tests). _AC-1..AC-6_
- **e2e** `test/openapi.e2e-spec.ts` (existing): the operation appears, no drift. _contract_

## Open points

- No unique `(plan_id, position)`: a reorder (US-06-07-api) rewriting positions would need it
  deferrable, which Prisma cannot express; the writer assigns 1…n.
- Version immutability is kept by code (no update path); no refusing row trigger as on
  `goal_progress_events` (pattern 06), since no AC asks for one.
- Until US-06-04-api (A1): a past or out-of-range week and an ineligible Goal are stored, and a
  finalized week answers `500`; the epic merges into `dev` only as a whole.
- `lockForPlan` takes the `GoalRef`s that `refOf` resolved and trusts their `projectId` (a Goal
  never changes Project). Resolving and comparing inside `goals`, as `lock()` does, is the
  alternative (spec-review F3); kept as is unless the human chooses otherwise.

## Feedback addressed

| Finding           | Change                                                                                                                                                                     |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1 (blocking)     | AC-4 adds the Workspace clause (A's plan for `W` does not stop B; A's rows unchanged); repository int and e2e rows test it.                                                |
| F2 (blocking)     | AC-1 states request order against ascending IDs; Tests label three Goals by sorted ID; repository int and e2e send `[c, a, b]` and check the response order and positions. |
| F3 (non-blocking) | Kept option (a); recorded under Open points for the human.                                                                                                                 |
| F4 (non-blocking) | e2e row: the `week` cases send a valid body.                                                                                                                               |
| F5 (non-blocking) | Persistence names the `Goal` back-relations of the two FKs.                                                                                                                |
| F6 (non-blocking) | `goal-references.spec.ts` row adds a Goal under an archived Project, not refused.                                                                                          |
