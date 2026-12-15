---
artifact_type: specification
story: US-06-04-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-12-15T18:53:32Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-06/US-06-04-api/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-04-api/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-04-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-02-api/spec.md, version: 2 }
feedback:
  - { at: 2026-12-15T18:52:42Z, from: SPEC_REVIEW, key: changes_required }
---

# US-06-04-api — Refuse a plan for an ineligible Goal or a closed week

## Summary

`POST /api/v1/focus/plans/{week}` (US-06-02-api) gains its lifecycle refusals. A week before the
current one or more than 4 weeks after it, a finalized week, and a Goal that is Completed,
archived or of an archived Project are refused with the codes of D-06-14, and nothing is stored.
The checks run in one Unit of Work, on the week row and the Project and Goal rows the transaction
already locks. No table, migration or new endpoint.

## Acceptance criteria

- **AC-1** Given a first confirm whose Goals include one or more that are Completed, archived or
  of an archived Project (a Goal carried from the previous week is newly selected, so it counts),
  then `409` with the top-level `code` of the first such Goal in request order
  (`project_archived`, `goal_archived` or `goal_completed`), and `fieldErrors` holding, for every
  such Goal, `goals.<i>.goalId: [<its own code>]` with `<i>` its index in the request. A Goal
  that breaks several rules gets one code, in the order Project archived → Goal archived →
  Completed. No plan, version, version-Goal, position or week row is stored. Active Goals of
  Active Projects are still accepted. _(WF-AC-05, 25; BR-021, BR-022; epic §2.1 5, §2.2 18, §4.1,
  §4.2; D-06-14; R3, R5, R6)_
- **AC-2** Given a week before the current Monday of the caller's Workspace, finalized or not,
  then `422 week_in_past`, no `fieldErrors`, and nothing is stored (no plan, and no week row).
  _(WF-AC-03, 27; BR-020; epic §2.1 2, §2.2 21–23, §4.4; D-06-14, C1; R2)_
- **AC-3** Given a week more than 4 weeks after the current Monday, then
  `422 week_beyond_planning_range`, no `fieldErrors`, nothing stored. The current week and the
  week 4 weeks after it are accepted; the week 5 weeks after is refused. When the `Clock` moves
  to the next week, the week that was beyond the range is accepted. _(WF-AC-02; BR-020 D40;
  FR-028; D-06-08, D-06-14; R2)_
- **AC-4** Given a finalized week inside the range (seeded, D-06-02), then `409 week_finalized`,
  no `fieldErrors`, nothing stored. A finalization racing the confirm does not slip between the
  check and the write: the confirm holds the week row `FOR SHARE` until commit, so a concurrent
  finalization waits and the later of the two sees the other's result; a confirm that starts while
  a finalization holds the week row waits, then is `409 week_finalized` with nothing stored. _(WF-AC-28; BR-029; NFR-003; ADR-014 → Finalized state
  and the lock; D-06-02, D-06-14; R1, R9)_
- **AC-5** Given a Goal archived, completed, or its Project archived, by a transaction
  that races the confirm, then the outcome is one of two: the confirm commits first and the
  change waits for it, or the change commits first and the confirm is refused as in AC-1. No plan
  holds a Goal that was ineligible when the plan was stored. _(NFR-003; BR-022; ADR-014 lock
  order; D-06-14; R4)_
- **AC-6** Order of checks. The refusals come in this order, the first that applies decides:
  `401` (`SessionGuard`, before any pipe) → `400` (`ValidationPipe` on `week` and the body) →
  `404`/`403` (a Goal not found or foreign) → `422 week_in_past` /
  `422 week_beyond_planning_range` → `409 week_finalized` → Goal eligibility (AC-1) →
  `409 stale_write`. `401` and `400` stay as they are (US-06-02-api AC-2, AC-6); this story adds
  the steps from `422` on. So a foreign Goal on a past week answers `403`; a finalized past week
  answers `422 week_in_past`; an ineligible Goal on a week that already has a plan answers the
  Goal code. The status, code and shape of every existing response are unchanged. _(D-06-14, C1;
  ADR-011; US-06-02-api AC-2, 4, 5, 6; R10)_

## Out of scope

- The retained-Goal exemption of BR-022 (second half), epic §2.3 30, and every refusal on a new
  version: US-06-07-api reuses the codes and the checks; a first confirm has no retained Goal.
- Finalizing a week (BR-029 write side, Glossary): EPIC-08; the finalized weeks of the tests are
  seeded (D-06-02). Reading a past or finalized plan: US-06-03-api, unchanged.
- FR-029 disabled Confirm, §4.2 warning, epic §2.2 18 "visible with a warning": web stories; the
  api only refuses. Messages for the new codes: web stories.
- FR-028 / D40 "range moves with the current week" display: US-06-01-api (`lastPlannableWeekStart`),
  unchanged.
- NFR-002: no new authorization; `404`/`403` stay first through `refOf` (ADR-011; R10).
- ADR-006, ADR-017: `focus` reads "today" only through `WeekCalendar.positionOf` (the `Clock`
  lives in `weeks`); no timezone arithmetic in `focus`.
- `module-map.md`, `api-patterns.md`: updated at acceptance.

## Design — api

### Endpoints

No new endpoint. `POST /api/v1/focus/plans/{week}` (`confirmWeeklyPlan`) keeps its auth and its
`201` success; request and response DTOs are unchanged.

OpenAPI of `confirmWeeklyPlan`, in `FocusController`: add `@ApiUnprocessableEntityResponse`
(`type: ApiErrorBody`, description naming `week_in_past` and `week_beyond_planning_range`); the
`@ApiConflictResponse` description lists `week_finalized`, `project_archived`, `goal_archived`,
`goal_completed` (with `fieldErrors` `goals.<i>.goalId`) and `stale_write`. The operation
description names the D40 range. Client regenerated
(`pnpm --filter @archipelago/api openapi:generate`), never hand-edited.

### Request and response DTOs

Unchanged. No shared vector: the rules are state-dependent, not request-shape rules, so no web
form mirrors them (ADR-004).

### Errors

| Status | Code                                                  | When                                                            | `fieldErrors`           |
| ------ | ----------------------------------------------------- | --------------------------------------------------------------- | ----------------------- |
| 422    | `week_in_past`                                        | AC-2: `week` < current Monday of the Workspace                  | none                    |
| 422    | `week_beyond_planning_range`                          | AC-3: `week` > current Monday + 4 weeks                         | none                    |
| 409    | `week_finalized`                                      | AC-4: the week row is finalized                                 | none                    |
| 409    | `project_archived`, `goal_archived`, `goal_completed` | AC-1: first ineligible Goal in request order decides the `code` | `goals.<i>.goalId` each |

Existing codes unchanged (`400`, `401`, `403 forbidden`, `404 goal_not_found`, `409 stale_write`).
Error body is `{ code, fieldErrors? }` (ADR-008, `ApiErrorException`); no message, no Goal name.
`422` for the range (ADR-008: a business rule refusing a valid request); `409` for a state that
conflicts (finalized week, Goal state), as `contributions` and `goals` already answer.

### Authorization

Unchanged (R10): `SessionGuard` → `CallerWorkspace.of` → `refOf` per Goal (ADR-011). Every new
check runs after it, on the caller's Workspace; the range and the eligibility read only that
Workspace's week history and the rows `refOf` resolved.

### Domain rules and module ownership

**`focus`** owns the D40 range (D-06-08) and the refusals of its plan write.

- `domain/planning-range.ts` adds
  `planningRefusalOf(weekStart: string, range: PlanningRangeValue): 'week_in_past' | 'week_beyond_planning_range' | null`
  next to `isPlannable`: `null` when `isPlannable`; `'week_in_past'` when `weekStart` is before
  `range.currentWeekStart`; otherwise `'week_beyond_planning_range'`. One rule, no second D40
  constant.
- `domain/errors.ts` adds `WeekInPastError`, `WeekBeyondPlanningRangeError` and
  `PlanGoalsNotEligibleError(goals: { index: number; reason: GoalIneligibility }[])`, where
  `GoalIneligibility = 'project_archived' | 'goal_archived' | 'goal_completed'` is declared here
  (a focus type; its three values are the codes of D-06-14) and `goals` is sorted by `index`.
- `application/confirm-first-plan.ts`: `ConfirmFirstPlan` gains `WeekCalendar` and `PlanningRange`
  dependencies; `execute` runs one `UnitOfWork.run`, in this order (C1, D-06-14):
  1. `CallerWorkspace.of` → `workspaceId`;
  2. `GoalReferences.refOf` per Goal in request order (unlocked; `404`/`403`);
  3. `WeekCalendar.positionOf(workspaceId, week, tx)` → `PlanningRange.from(currentWeekStart)` →
     `planningRefusalOf`; a non-null result throws `WeekInPastError` /
     `WeekBeyondPlanningRangeError` before any lock (no week row);
  4. `WeekLock.assertOpen(workspaceId, [week], tx)` (throws `WeekFinalizedError`, mapped in the
     controller);
  5. `GoalReferences.lockForPlan({ goals: refs, caller }, tx)` → the refused Goals; when not
     empty, throws `PlanGoalsNotEligibleError` with each Goal's request index (a Goal ID appears
     once: duplicates are `400`); the whole transaction rolls back, including the week row of
     step 4;
  6. `createFirst` (unchanged); `null` → `StalePlanWriteError`; assemble (unchanged).
- Every Goal of a first confirm is newly selected (R3): no exemption.

**`goals`** changes one contract method, no ownership change, no ADR (R4):

- `GoalReferences.lockForPlan({ goals: GoalRef[], caller }, tx): Promise<ReadonlyMap<string, GoalRefusal>>`
  (was `Promise<void>`). Same locks and order as today (distinct Projects ascending through
  `ProjectReferences.lockOfChild`, whose `{ archived }` is now kept; then Goals ascending through
  `findForShare`, whose `status` and `archived` are now kept). It returns, per Goal ID, the first
  refusal in the order Project archived → Goal archived → Completed; Goals that pass are absent.
  It throws nothing for a lifecycle state; a missing Goal stays a plain `Error`.
- `GoalRefusal = 'project_archived' | 'goal_archived' | 'goal_completed'` is exported from
  `goals/contracts`. A private helper `refusalOf(projectArchived, goal)` holds the three tests,
  shared with `lock()`, which maps its result to `GoalProjectArchivedError` /
  `GoalArchivedError` / `GoalCompletedError` as today (behavior of `lockForNew` and
  `lockForExisting` unchanged). The doc comments of `lockForPlan` and of the class drop
  "No lifecycle or date check (US-06-04-api)" and say it returns the refusals and has no date check.
- No other contract file, repository or error class changes.

**`weeks`**, `projects`, `workspaces`: unchanged. `focus` → `goals` and `focus` → `weeks`
dependencies already exist; no cycle.

### Mapping (`focus/presentation/focus.controller.ts`, `toApiError`)

| Error                                    | Response                                                                                     |
| ---------------------------------------- | -------------------------------------------------------------------------------------------- |
| `WeekInPastError`                        | `422 week_in_past`                                                                           |
| `WeekBeyondPlanningRangeError`           | `422 week_beyond_planning_range`                                                             |
| `WeekFinalizedError` (`weeks/contracts`) | `409 week_finalized`                                                                         |
| `PlanGoalsNotEligibleError`              | `409` first `goals[0].reason`; `fieldErrors` `{ 'goals.<index>.goalId': [reason] }` per item |

Today `WeekFinalizedError` is unmapped (`500`).

### Persistence

None: no model, migration or index. Atomicity is the existing Unit of Work: a refusal throws
inside `UnitOfWork.run`, which rolls back every write of the request, including the week row
`assertOpen` creates (R7).

### Side effects

None.

### Shared vectors

None (see Request and response DTOs).

## Tests (for plan and test stages)

Helpers: `createUserWithWorkspace`, `insertProject`, `insertGoal`, `seedGoals`
(`weekly-plan-fixtures.ts`; options `projectArchived`, `goalArchived`, `goalStatus`),
`insertWeek(ws, week, finalized)`, `weekRowsOf`, `planRowsOf`, `weekCaller`, `FakeClock`,
`waitsForLock` (`goal-status-race.ts`). The e2e and int suites run at `2026-03-18`
(current Monday `2026-03-16`, last plannable `2026-04-13`).

- **unit** `focus/domain/planning-range.spec.ts` (existing, extended): `planningRefusalOf`
  — `2026-03-09` → `week_in_past`; `2026-03-16` and `2026-04-13` → `null`; `2026-04-20` →
  `week_beyond_planning_range`. _AC-2, AC-3_
- **unit** `focus/application/confirm-first-plan.spec.ts` (existing, extended; the setup adds
  fakes of `WeekCalendar` and `PlanningRange`): call order Workspace → `refOf` per Goal →
  `positionOf` → `assertOpen` → `lockForPlan` → `createFirst`; a past or far week throws
  `WeekInPastError` / `WeekBeyondPlanningRangeError` before `assertOpen`, `lockForPlan` and
  `createFirst`; a failing `refOf` stops before `positionOf` (`403` wins over the range); a
  non-empty `lockForPlan` answer throws `PlanGoalsNotEligibleError` with every request index in
  ascending order and no `createFirst`; a finalized week with an ineligible Goal rethrows
  `WeekFinalizedError` before `lockForPlan`; an ineligible Goal with a plan existing throws
  `PlanGoalsNotEligibleError`, not `StalePlanWriteError`. _AC-1..AC-3, AC-6_ The existing
  `rethrows WeekFinalizedError unchanged…` test stays.
- **unit** `goals/application/goal-references.spec.ts` (existing): the test
  `does not refuse %s (C1)` of the `lockForPlan` describe changes meaning (C1 of US-06-02-api no
  longer holds): it becomes "returns the refusal of %s" (`goal_archived`, `goal_completed`,
  `project_archived`); added: a Goal that breaks several rules gets one code, in the order
  Project archived → Goal archived → Completed; Active Goals of an Active Project give an empty
  map; the lock order and calls of the existing tests are unchanged; `lockForNew` and
  `lockForExisting` still throw the three error classes. _AC-1_
- **int** `focus/application/confirm-first-plan.int-spec.ts` (existing): the test
  `does not refuse an archived Goal or a Goal of an archived Project until US-06-04-api (A1, C1)`
  is replaced by refusals — an archived Goal, a Completed Goal and a Goal of an archived Project
  each give `PlanGoalsNotEligibleError` with its reason, and `planRowsOf` and `weekRowsOf` are
  empty; two ineligible Goals among three name both indexes, the Active one is absent; a past
  week and a week 5 weeks ahead give the range errors and `weekRowsOf` is empty (no week row);
  the existing finalized-week test keeps `WeekFinalizedError` and an empty `planRowsOf`; a finalized
  past week gives `WeekInPastError`. _AC-1..AC-4, AC-6_
- **int (race)** `focus/application/confirm-first-plan.race.int-spec.ts` (new; `ConfirmFirstPlan`
  built by hand as in `confirm-first-plan.int-spec.ts`; held connection and `waitsForLock` as
  `goals/application/goal-references.race.int-spec.ts` and
  `contributions/application/create-contribution.race.int-spec.ts`). Week `W` = `2026-03-16`,
  seeded open with `insertWeek(ws, W)`; one Project and one Active Goal at progress 100
  (`insertProject`, `insertGoal`, as `seed()` of `goal-references.race.int-spec.ts`; `CompleteGoal`
  refuses a Goal below 100); every confirm sends that one Goal. Four changes: finalize `W`, archive the Project, archive
  the Goal, complete the Goal. Both sides of each overlap:
  1. **Confirm first.** The confirm is paused in `createFirst` (a test `WeeklyPlanRepository` that
     awaits a release signal, then calls `PrismaWeeklyPlanRepository`), so it holds the week row and
     the Project and Goal rows `FOR SHARE`. The change is started (an `UPDATE` of `finalized_at`
     on `W` for finalize; the `archiveProject`, `archiveGoal`, `completeGoal` use cases of the
     goals test module for the others); `waitsForLock` is `true` and the change has not settled. Release: the confirm
     resolves with the plan holding the Goal, then the change commits (week finalized, resp. Goal
     or Project changed). _AC-4, AC-5 (R9)_
  2. **Change first.** The change's `UPDATE` (as `uncommitted` in `goal-references.race.int-spec.ts`;
     `finalized_at = now()` on `W` for finalize) is written and left uncommitted on a held
     connection. The confirm is started; `waitsForLock` is `true` and the confirm has not settled
     (it waits at `assertOpen` for finalize, at `lockForPlan` for the others). `COMMIT`: the
     confirm rejects with `WeekFinalizedError`, resp. `PlanGoalsNotEligibleError` with reason
     `project_archived` / `goal_archived` / `goal_completed` at index 0; `planRowsOf` is empty and
     `weekRowsOf` is the seeded row only. This proves the decision is taken on the locked rows, not
     on the unlocked `refOf` read (R4; ADR-014 "later mutations see the finalized state").
     _AC-1, AC-4, AC-5_
- **e2e** `test/focus-plans.e2e-spec.ts` (existing, extended): `409 project_archived`,
  `409 goal_archived`, `409 goal_completed`, each with its `fieldErrors`; two ineligible Goals
  among three: top-level `code` of the first in request order, `fieldErrors` for both indexes
  with their own codes; a Goal that is archived and Completed gives `goal_archived`; `422
week_in_past` for a past week (also one seeded finalized), `422 week_beyond_planning_range` for
  the week 5 weeks ahead, `201` for the week 4 weeks ahead, and that week 5 weeks ahead `201`
  when the clock is set one week on before `weekCaller` signs in (pattern 03);
  `409 week_finalized` on a seeded finalized current week; in each
  refusal `planRowsOf` is empty and `weekRowsOf` has no new row; precedence: a foreign Goal on a
  past week → `403`, a past finalized week → `422 week_in_past`, an ineligible Goal on a week that
  has a plan → the Goal code. The existing cases stay green. _AC-1..AC-4, AC-6_
- **e2e** `test/openapi.e2e-spec.ts` (existing): `confirmWeeklyPlan` documents the `422` and the
  new `409` codes, no drift against the generated client. _contract_

## Open points

- `PlanGoalsNotEligibleError` carries request indexes, so the controller can build `fieldErrors`
  without the Goal contract knowing the request. US-06-07-api reuses `lockForPlan`'s answer
  filtered to the newly added Goals (the retained Goals are skipped by the caller).
- `lockForPlan` keeps taking the `GoalRef`s `refOf` resolved (the alternative of US-06-02-api
  spec-review F3); the `GoalRefusal` it returns is read under the same share locks, so a Goal
  archived between `refOf` and the lock is seen as refused (R4).
- A Goal already completed in a week of a past finalized plan is not touched: this story only
  writes a first plan.
- `GoalIneligibility` (focus domain) and `GoalRefusal` (goals contract) share three values; kept
  apart so the focus domain does not depend on another module's contract (spec-review F4, option
  a). Option b (`PlanGoalsNotEligibleError` in `focus/application` using `GoalRefusal`) is the
  human's to choose.

## Feedback addressed

| Finding           | Change                                                                                                                                                                                                                                   |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1 (blocking)     | AC-6 now orders `401` (guard) → `400` (pipe) → `404`/`403` → …, states both as unchanged from US-06-02-api AC-2, AC-6, and that this story adds the steps from `422` on.                                                                 |
| F2 (blocking)     | Race file rewritten: for finalize and each Goal/Project change, both sides overlap — confirm paused holding its locks while the change waits, and the change held uncommitted while the confirm waits, then refused with nothing stored. |
| F3 (non-blocking) | e2e row: the clock is set one week on before `weekCaller` signs in (pattern 03).                                                                                                                                                         |
| F4 (non-blocking) | Kept option (a); recorded under Open points for the human.                                                                                                                                                                               |
