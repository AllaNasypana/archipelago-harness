---
artifact_type: specification
story: US-06-07-api
layer: api
version: 3
status: APPROVED
updated_at: 2026-12-15T20:32:18Z
produced_by: spec-writer
risk: high
inputs:
  - { path: docs/stories/epic-06/US-06-07-api/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-07-api/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-07-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-04-api/spec.md, version: 2 }
feedback:
  - { at: 2026-12-15T20:23:41Z, from: SPEC_REVIEW, key: changes_required }
  - at: 2026-12-15T20:30:32Z
    from: HUMAN_SPEC_APPROVAL
    comment: '1) int-тест: order-only на version 1, потім substantive з version 1 і старим порядком → v2 зі старим порядком (D-06-16). 2) Tests: finalizeWeek після confirm замість insertWeek; retained ineligible Goal архівується/завершується після confirm. 3) AC-4: version не дорівнює Current (менша або більша) → 409 stale_write, тест на більшу. F7: (a), без змін.'
---

# US-06-07-api — Save a changed plan as a new version

## Summary

`PUT /api/v1/focus/plans/{week}` saves a confirmed plan of a current or plannable future week
again. A change of its Goals or Planned Attention stores version N + 1 (full immutable snapshot,
server time, new Current); a new order alone rewrites the plan's order with no version; an
unchanged save writes nothing. A stale `version` is `409 stale_write` before any eligibility
check; Goals of the Current version stay even when now ineligible, newly added ones follow the
US-06-04-api refusals. One Unit of Work; no new table or migration.

## Acceptance criteria

- **AC-1** Given a confirmed plan of the current week or of a week up to 4 weeks after it (at
  clock `2026-03-18`: `2026-03-16` … `2026-04-13`) at Current version N and a request with `version` N whose Goals
  or any Planned Attention differ from version N (Goal added, dropped, replaced or re-allocated),
  then `200` with the plan DTO at `version` N + 1, `confirmedAt` = `Clock` time, the Goals in
  request order. Stored: one new version row N + 1 with exactly the request's Goals and Planned
  Attention, `weekly_plans.version` = N + 1. Every older version row and its Goal rows, the
  Original v1 included, deep-equal their snapshot before the save. _(WF-AC-12, 13, 14, 19, 20;
  FR-030; BR-020; epic §2.2 13, 24, §4.3, WF-04; BRD §6 Plan Version; ADR-006)_
- **AC-2** Given a request with `version` N whose Goals and Planned Attention equal version N
  and whose order differs, then `200` with the Goals in the new order, `version` N and the
  `confirmedAt` of version N; only position rows change, no version row is added. A repeat of the
  applied request is `200` with the same body and writes nothing (A1). Accepted risk (D-06-16):
  a later save at the same `version`, reorder or substantive, may overwrite this order with no
  `409`; no version, Goal or Planned Attention is lost. _(WF-AC-15; BR-020 D41; FR-030 D41;
  epic §3 Order, §4.3; D-06-11, D-06-16)_
- **AC-3** Given a request equal to version N in Goals, Planned Attention and order, then `200`
  with the plan as it is; no row of the four plan tables changes and the Workspace revision is
  unchanged. _(WF-AC-15; epic §2.2 15, §9 "Save unchanged plan"; C2)_
- **AC-4** Given `version` not equal to the Current one — below it (another save won, or the
  repeat of an applied substantive save) or above it — or a week with no confirmed plan, then
  `409 stale_write` with no `fieldErrors`, nothing changes; this holds even when a Goal of the request is ineligible. Two
  concurrent substantive saves at the same `version`: one `200`, the other `409 stale_write`,
  one version N + 1 stored. _(NFR-003; ADR-012 Write, Refusal, One name; ADR-016 §1; D-06-09,
  D-06-17; epic §8, §9 "Concurrent version save")_
- **AC-5** Given a Goal of Current version N that is now Completed, archived or of an archived
  Project, then it may stay in version N + 1, with its Planned Attention changed or not, and its
  live state shows in the response (`goals[i].completed`, `goals[i].archived`,
  `goals[i].project.archived` = `true`). Given a Goal not in version N (newly added, or re-added
  from an older version) that is ineligible, then `409` as US-06-04-api AC-1: top-level `code` of
  the first such Goal in request order, `fieldErrors` `goals.<i>.goalId` for each such Goal only
  (retained ones never listed), nothing stored. Race with Archive Goal, Complete Goal or Archive
  Project on that Goal (as US-06-04-api AC-5): for a newly added Goal, either the save commits
  first and the change waits for it, or the change commits first and the save is refused as above;
  for a retained Goal the save succeeds either way, its response showing the state it read. No
  version holds a newly added Goal that was ineligible when the version was stored. _(BR-022; epic §2.3 30, §4.3, §8, §9; GOAL-AC-31, 32; PRJ-BR-017; NFR-003; D-03-05, D-06-03,
  D-06-14, D-06-17; C1)_
- **AC-6** Week and shape refusals, nothing stored: a week before the current Monday (finalized
  or not) → `422 week_in_past`; more than 4 weeks after it → `422 week_beyond_planning_range`; a
  week in range finalized after its plan was confirmed (tests finalize it, D-06-02) →
  `409 week_finalized`; a total above 100 → `400 validation_failed` `goals: [max_total]`; the other BR-019 shape rules and `version`
  outside 1…2147483647 → `400 validation_failed` as the confirm. A finalization racing the save
  waits for it, or commits first and the save is `409 week_finalized`, nothing stored.
  _(WF-AC-08, 27, 28; BR-019, BR-020 D40, BR-029; NFR-003; epic §2.1 8, §2.2 21, 22, §4.4; D-06-02, D-06-08, D-06-10, D-06-14)_
- **AC-7** Order of checks, the first that applies decides: `401` (`SessionGuard`) → `400`
  (pipe) → `404 goal_not_found` / `403 forbidden` → `422` range → `409 week_finalized` →
  `409 stale_write` (plan row locked) → eligibility of Goals not in version N → write. So a
  foreign Goal on a past week is `403`; a finalized past week is `422 week_in_past`; a stale
  `version` on a finalized week is `409 week_finalized`; a stale `version` with a newly added
  archived Goal is `409 stale_write`. _(D-06-14, D-06-17; ADR-011; NFR-002)_

## Out of scope

- FR-030 Version History and how dropped Goals show there: US-06-10-api.
- FR-030 "Save Changes enabled only on substantive change", unsaved-navigation prompt, the
  warnings in Edit, conflict view, epic §9 UX rows (keep draft, actionable error): US-06-07-web.
  The api answers an unchanged save `200` (C2) and returns live Goal states for the warnings.
- BR-029 / epic §2.2 22 write side (finalizing a week): EPIC-08; tests set `finalized_at` (`finalizeWeek`).
- BR-020 "no retrospective Original Plan": a save never creates a plan (no plan → `409`, AC-4);
  the first confirm is US-06-02-api / US-06-04-api, unchanged.
- ADR-012 note pointing to D-06-16 (C4): written at HUMAN_ACCEPTANCE, not by a stage.
- `module-map.md` `focus` row, `api-patterns.md` pattern 01 (order-only exception): at acceptance.
- Epic §12 concurrency message: the api has no message (ADR-008).

## Design — api

### Endpoint

`PUT /api/v1/focus/plans/{week}`, `operationId: saveWeeklyPlan`, `@UseGuards(SessionGuard)`,
`@ApiBearerAuth()`, `200` (Nest's `PUT` default; D-06-18). Params: `WeeklyPlanParamsDto` (unchanged).
OpenAPI: `@ApiOkResponse({ type: WeeklyPlanResponseDto })`; `400`, `401` (`SESSION_CODES`),
`403`, `404`, `422` and `409` as the confirm's, the `409` description naming `week_finalized`,
`stale_write` (a `version` other than Current, or no plan), then `project_archived`, `goal_archived`,
`goal_completed` with `fieldErrors` `goals.<i>.goalId` for newly added Goals (BR-022); operation
description names vN+1, order-only and unchanged saves (D41, D-06-16). Client regenerated
(`pnpm --filter @archipelago/api openapi:generate`), never hand-edited.

### Request DTO — `presentation/save-weekly-plan.request.dto.ts` (new)

- `version`: integer, `@IsInt @Min(1) @Max(2147483647)` (pattern 01; D-06-09); codes `is_int`,
  `min`, `max`.
- `goals`: `PlanGoalDto[]`, 1–5 items, the confirm's rules: lower-cased UUID `goalId`,
  `array_unique`, `max_total`, `plannedAttention` integer 1–100 (BR-019, D-06-10).

`goals` is declared once: a base class holding it, extended by `ConfirmWeeklyPlanRequestDto`
(its `version` `@Min(0) @Max(0)` and tests unchanged) and `SaveWeeklyPlanRequestDto`. Unknown
keys → `whitelist_validation` (ADR-011: no `workspaceId`).

### Response DTO

`WeeklyPlanResponseDto` (D-06-13), unchanged: `version` = the Current after the save, Goals in
plan order with live name, `completed`, `archived`, Project state; totals derived.

### Errors

All existing; `toApiError` unchanged and reused.

| Status | Code                                                  | When                                     |
| ------ | ----------------------------------------------------- | ---------------------------------------- |
| 400    | `validation_failed`                                   | AC-6: shape, total, `version` bounds     |
| 401    | `session_invalid`, `session_expired`                  | guard                                    |
| 403    | `forbidden`                                           | a Goal of another Workspace              |
| 404    | `goal_not_found`                                      | unknown Goal                             |
| 422    | `week_in_past`, `week_beyond_planning_range`          | AC-6                                     |
| 409    | `week_finalized`                                      | AC-6                                     |
| 409    | `stale_write`                                         | AC-4; no `fieldErrors`                   |
| 409    | `project_archived`, `goal_archived`, `goal_completed` | AC-5; `fieldErrors` per newly added Goal |

### Authorization

`SessionGuard` → `CallerWorkspace.of` → `GoalReferences.refOf` per Goal (ADR-011, pattern 08).
The plan is read and locked only by `(workspace_id, week_start)` of the caller: another
Workspace's plan of the same Monday is neither seen nor changed (it is "no plan" → `409`).

### Domain rules and module ownership

**`focus`** owns versions, order and the D40 range (D-06-08); `goals`, `weeks`, `workspaces`
contracts unchanged.

- `domain/plan-change.ts` (new), pure:
  - `planChangeOf(current: PlanGoal[], requested: PlanGoal[]): 'substantive' | 'order_only' | 'unchanged'`
    — `current` = Goals of version N in plan order. `substantive` when the Goal ID sets differ or
    any Goal's Planned Attention differs (BR-020 D41); else `order_only` when the ID sequence
    differs; else `unchanged`. IDs compare as lower-case text (DTO lower-cases; PostgreSQL
    `::text` is lower-case).
  - `positionsAfter(planOrder: string[], requested: string[]): string[]` — C3: `requested` in
    request order (positions 1..n), then every other Goal of `planOrder` in its previous relative
    order (n + 1…). A re-added Goal takes its request position.
- `application/save-plan-changes.ts` (new) `SavePlanChanges.execute({ userId, week, version, goals }): Promise<WeeklyPlanRead>`,
  dependencies as `ConfirmFirstPlan`; one `UnitOfWork.run`:
  1. `CallerWorkspace.of` → `workspaceId`;
  2. `refOf` per Goal in request order (unlocked; `404`/`403`);
  3. `positionOf` → `PlanningRange.from` → `planningRefusalOf` → `WeekInPastError` /
     `WeekBeyondPlanningRangeError`, before any lock or week row;
  4. `WeekLock.assertOpen(workspaceId, [week], tx)` → `WeekFinalizedError`;
  5. `plans.lockForSave` → `null` or `locked.version !== version` → `StalePlanWriteError`
     (D-06-17: before eligibility);
  6. `GoalReferences.lockForPlan({ goals: refs, caller }, tx)` (locks every Goal, R8); refusals
     of Goals in `locked.current` are dropped (retained, C1); the rest → `PlanGoalsNotEligibleError`
     with request indexes, ascending;
  7. `planChangeOf(locked.current.goals, goals)`: `unchanged` → no write; `order_only` →
     `plans.reorder(positionsAfter(locked.order, ids))`; `substantive` → `plans.addVersion`
     (`false` → `StalePlanWriteError`), then `plans.reorder(positionsAfter(…))`;
  8. `findCurrent` → `assembler.assemble` (unchanged).
- Lock order (ADR-014, pattern 01): week row `FOR SHARE` → plan row `FOR UPDATE` → Projects →
  Goals `FOR SHARE` (`lockForPlan`). Differs from the confirm (Goals before its insert), and is
  deadlock-free: only a save locks an existing plan row, and always before Goals; the confirm's
  `ON CONFLICT DO NOTHING` takes no lock on a committed plan; Goal and Project transitions never
  touch plan rows.
- Errors reused from `domain/errors.ts`; `StalePlanWriteError`'s comment widens to "a `version`
  other than Current, or no plan".

### Persistence — `WeeklyPlanRepository` (+ `PrismaWeeklyPlanRepository`)

No model, migration or index change; constraints that hold the invariants already exist: unique
`(plan_id, number)`, `(version_id, goal_id)`, `(plan_id, goal_id)`, CHECKs `number >= 1`,
`planned_attention` 1–100, `position >= 1`.

- `lockForSave({ workspaceId, weekStart }, tx): Promise<{ planId; version; current: StoredPlan; order: string[] } | null>`
  — `SELECT id, version … FROM app.weekly_plans WHERE workspace_id AND week_start FOR UPDATE`
  (no `UPDATE`, so no revision bump, C2); then the Current version's Goals in position order and
  every position row's `goal_id` in position order.
- `addVersion({ workspaceId, planId, expectedVersion, confirmedAt, goals }, tx): Promise<boolean>`
  — the ADR-012 Write conditional statement (pattern 01) on `app.weekly_plans`:
  `SET version = version + 1 WHERE id AND workspace_id AND version = expectedVersion RETURNING version`; 0 rows →
  `false`, nothing inserted; else inserts the version row `number` = the returned version with
  `confirmedAt`, and one version-Goal row per Goal. Under `lockForSave`'s lock `false` cannot
  happen; the branch stays as the defence ADR-012 Write requires.
- `reorder({ workspaceId, planId, order: string[] }, tx): Promise<void>` — position `i + 1` for
  `order[i]`: insert a missing row, update a row whose position differs, leave an equal one
  unwritten (`ON CONFLICT (plan_id, goal_id) DO UPDATE`, guarded by
  `WHERE position IS DISTINCT FROM EXCLUDED.position`).

`findCurrent` and `createFirst` unchanged; `weekly_plans.version` stays equal to the latest
version number, so `findCurrent`'s join holds (context R1).

### Side effects

None. An unchanged save writes no row, so no revision trigger fires (`assertOpen`'s
`ON CONFLICT DO NOTHING` on the existing week row writes nothing).

### Module wiring

`FocusModule` provides `SavePlanChanges` as it provides `ConfirmFirstPlan`; `FocusController`
gains `saveWeeklyPlan`, mapping `body.goals` to `PlanGoal`s and errors with `toApiError`.

### Shared vectors

No new set (ADR-004): the save body reuses `weeklyPlanVectors` (`plannedAttention`, `goals`,
`total`); `version` is a transport case tested beside the DTO.

## Tests (for plan and test stages)

Helpers: `createUserWithWorkspace`, `seedGoals` / `insertGoal` / `insertProject`
(options `projectArchived`, `goalArchived`, `goalStatus`; for newly added Goals only),
`finalizeWeek(ws, week)` (`test/support/week-fixtures.ts`), `planRowsOf`, `weekRowsOf`,
`weekCaller`, `FakeClock`, `waitsForLock` (`test/support/goal-status-race.ts`). Clock
`2026-03-18` (current Monday `2026-03-16`). Setup follows the real sequence, no `insertWeek`:

- a plan is confirmed by `ConfirmFirstPlan` (int) or `POST` (e2e), which creates its week row;
- a finalized week is that week after `finalizeWeek`, called once its plan is confirmed;
- a retained ineligible Goal is Active when confirmed (Complete needs progress 100), then changed:
  int through `archiveGoal`, `completeGoal`, `archiveProject` of `compileGoalsTestModule`
  (as `confirm-first-plan.race.int-spec.ts`); e2e through
  `POST /api/v1/goals/{id}/archive`, `/goals/{id}/complete`, `/projects/{id}/archive`.

- **unit** `focus/domain/plan-change.spec.ts` (new): `planChangeOf` — added, dropped, replaced
  Goal and one changed Planned Attention → `substantive`; same pairs reordered → `order_only`;
  identical → `unchanged`; reorder plus a changed allocation → `substantive`. `positionsAfter` —
  `[a,b,c]` + request `[c,a]` → `[c,a,b]`; `[a,b,c,d]` (d dropped earlier) + `[d,b]` →
  `[d,b,a,c]`. _AC-1, AC-2, AC-3, AC-5_
- **unit** `focus/presentation/save-weekly-plan.request.dto.spec.ts` (new): the three
  `weeklyPlanVectors` sets as the confirm DTO spec iterates them; `version` accepts 1 and
  2147483647, rejects `undefined`/`'1'`/`0.5`/`null` `is_int`, `0` `min`, 2147483648 `max`;
  unknown key `whitelist_validation`. _AC-6_
- **unit** `focus/application/save-plan-changes.spec.ts` (new, fakes): call order Workspace →
  `refOf` → `positionOf` → `assertOpen` → `lockForSave` → `lockForPlan` → write; range refusal
  before `assertOpen`; `lockForSave` `null`, a lower or a higher version → `StalePlanWriteError` before
  `lockForPlan`; a refusal of a retained Goal ignored, of a new one thrown with its index;
  `unchanged` calls no write; `order_only` calls `reorder` only; `substantive` calls `addVersion`
  then `reorder`; `addVersion` `false` → `StalePlanWriteError`. _AC-1..AC-5, AC-7_
- **int** `focus/infrastructure/prisma-weekly-plan-repository.int-spec.ts` (existing, extended):
  `lockForSave` answers version, Current Goals and full order, `null` for another Workspace's
  plan; `addVersion` stores N + 1 and raises `weekly_plans.version`, `false` and no row for a
  wrong `expectedVersion`; `reorder` writes C3 positions. _AC-1, AC-2, AC-4_
- **int** `focus/application/save-plan-changes.int-spec.ts` (new; built on
  `compileGoalsTestModule` as the race spec), each case on rows set up per Helpers:
  - v1 → v2 → v3, v1 and v2 rows deep-equal their snapshots; a plan confirmed on the last
    plannable week `2026-04-13` saved v2 (plan `version` 2, v1 row unchanged). _AC-1_
  - order-only: `planRowsOf` versions unchanged, positions new. D-06-16 risk: two order-only
    saves at version 1 with different orders both resolve, stored order the second, `version` 1;
    then a substantive save at version 1 sending the order before those reorders resolves v2 and
    the positions are that older order. _AC-2_
  - unchanged: `planRowsOf`, `app.workspaces.revision` equal before/after. _AC-3_
  - `StalePlanWriteError`, rows unchanged: `version` below Current, above it (2 on a v1 plan), no
    plan (`weekRowsOf` has no new row: the `assertOpen` insert rolled back), and below Current with
    a newly added archived Goal. _AC-4, AC-7_
  - retained: three Goals confirmed Active in v1, then one completed, one archived, one with its
    Project archived; a save with a new allocation for each resolves N + 1, the returned
    `WeeklyPlanRead` showing `completed: true`, `archived: true`, `project.archived: true`
    respectively. A newly added and a re-added ineligible Goal (in v1, dropped in v2, then archived)
    refused with their indexes, the retained one not listed. _AC-5_
  - week confirmed, then `finalizeWeek` → `WeekFinalizedError`; a plan confirmed at clock
    `2026-03-11` on `2026-03-09`, clock set to `2026-03-18`, week finalized → `WeekInPastError`.
    _AC-6, AC-7_
  - all-or-nothing: `reorder` rejecting after `addVersion` (pattern 03) leaves rows equal to the
    snapshot. _AC-1_
- **int (race)** `focus/application/save-plan-changes.race.int-spec.ts` (new; helpers as
  `confirm-first-plan.race.int-spec.ts`, its `PausedPlans` pausing `addVersion`). Seed per case: weeks `W` = `2026-03-16` and `W1` = `2026-03-23`; Goal `G`
  (Active, progress 100) in Project P, Goal `G0` in another Project; plan of `W` v1 = `[G0]`,
  plan of `W1` v1 = `[G0, G]`, both confirmed by `ConfirmFirstPlan`. Every save is substantive:
  on `W` `[G0, G]` (G newly added), on `W1` `[G0, G]` with G0's allocation changed (G retained).
  1. Two saves of `W` at version 1, the first paused in `addVersion` holding the plan row: the
     second waits (`waitsForLock`), then rejects `StalePlanWriteError`; one v2 stored. _AC-4_
  2. Per change of `CHANGES`, save first:
     the save of `W` is paused in `addVersion`, holding the week row and G `FOR SHARE`; the
     change waits (`waitsForLock` true, not settled). Release: the save resolves v2 with G (`archived`, `completed`, `project.archived` all `false`), then
     the change commits (`expectChanged`). _AC-5, AC-6_
  3. Per change, change first: the change is held `uncommitted`; the save of `W` waits
     (`waitsForLock` true; at `assertOpen` for finalize, at `lockForPlan` for the others).
     `COMMIT`: it rejects `WeekFinalizedError`, resp. `PlanGoalsNotEligibleError` with the
     change's reason at index 1; `planRowsOf` equals its snapshot before the save. _AC-5, AC-6_
  4. Per Goal change, change first on `W1`: the save waits at `lockForPlan`; after `COMMIT` it
     resolves v2 holding G, with `project.archived`, `archived` or `completed` `true` as changed.
     _AC-5_
- **e2e** `test/focus-plan-save.e2e-spec.ts` (new): `200` vN+1 body and stored rows; `POST`
  confirm on `2026-04-13`, then `PUT` at `version: 1` with a changed allocation → `200`,
  `version: 2`, a v2 row stored; order-only `200` and its repeat `200`; unchanged `200` with
  `GET /api/v1/workspace/revision` equal (as `test/contributions-delete.e2e-spec.ts`); repeat of a
  substantive save `409 stale_write`; `version: 2` on a v1 plan `409 stale_write`;
  `409 stale_write` with no plan and no new week row; retained Goals confirmed Active, then
  completed, archived, Project archived (Helpers): each `200` with `goals[i].completed`,
  `goals[i].archived`, `goals[i].project.archived` `true` respectively; retained vs new ineligible
  `fieldErrors`; `422` both on weeks with no plan (the range decides before the plan is read);
  confirm, `finalizeWeek`, then `409 week_finalized`; `400` total / `version: 0`; `401` without a
  session; `403`, `404`; AC-7 precedence: foreign Goal on a past week `403`, stale `version` on a
  week finalized after confirm `409 week_finalized`, stale `version` with a newly added archived
  Goal `409 stale_write` (finalized past week: int); `POST` of a week that has a plan still
  `409 stale_write`. _AC-1..AC-7_
- **e2e** `test/openapi.e2e-spec.ts` (existing): `saveWeeklyPlan` with `200`
  `WeeklyPlanResponseDto`, `400/401/403/404/422/409` `ApiError`, `version` minimum 1; no drift
  against the generated client. _contract_

## Open points

- A retained Goal's save-first race is not a separate case: before the change commits, the
  save's `lockForPlan` sees G eligible, so it is the newly added case 2 (F7 (a), owner).
- `insertPlanVersion` (`test/support/weekly-plan-fixtures.ts`) says "no write path of later
  versions exists yet": its doc comment goes stale; the plan may reword it (read tests still use it).
- `lockForPlan` keeps its "A first plan" doc comment wording; the plan widens it to "a plan
  write".

## Feedback addressed

Owner comment at HUMAN_SPEC_APPROVAL:

- **1** Tests → int, order-only: after two reorders at version 1, a substantive save at version 1
  with the older order → v2, positions in that order.
- **2** Tests → Helpers: no `insertWeek`; `finalizeWeek` after the confirm; retained ineligible
  Goals confirmed Active, then changed (int: goals test module; e2e: endpoints). AC-6, Out of
  scope, int and e2e follow; the finalized past-week precedence case moves to int.
- **3** AC-4: `version` below or above Current → `409 stale_write`; unit, int, e2e test above.
- **F7** Option (a), no change.
