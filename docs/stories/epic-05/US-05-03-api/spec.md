---
artifact_type: specification
story: US-05-03-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-12-12T14:10:45Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-05/US-05-03-api/story.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-03-api/context.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-03-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-02-api/spec.md, version: 2 }
feedback:
  - { at: 2026-12-12T14:09:30Z, from: SPEC_REVIEW, key: changes_required }
---

# US-05-03-api — Refuse progress for a locked Goal or week

## Summary

`PATCH /api/v1/goals/:id/progress` (US-05-02-api) now refuses with `409` a Goal that is Completed
or Archived, a Goal of an archived Project, and a save whose server-timestamp week is finalized.
The refusals run under the week and Project locks the write already takes, in the fixed order of
C1, and the conditional write carries a lifecycle guard, so a concurrent Archive or Complete never
leaves a half-applied update. No new endpoint, DTO field, error code or migration.

## Acceptance criteria

- **AC-1** Given a Completed, non-archived Goal, when I send a valid update (any `version`, any
  value, incl. the stored one), then `409 goal_completed` with no `fieldErrors` and no state copy,
  and nothing is written (AC-6). After Reopen (`version` + 1) the same update with the re-read
  `version` succeeds with `200`; with the old `version` it is `409 stale_write`. _(story AC-1;
  PRG-AC-24, PRG-AC-39; EPIC-03 GOAL-AC-25; BR-010; D-03-05; C1, R5)_
- **AC-2** Given an Archived Goal, or a Goal whose Project is archived, then `409 goal_archived`
  resp. `409 project_archived`, whatever the `version` and value, and nothing is written (AC-6).
  Project and Goal both archived answers `project_archived`; Archived + Completed answers
  `goal_archived`. Archiving a Project changes neither the Goal's `status`, `archived` nor
  `version`. _(story AC-2; PRG-AC-26, 27, 39; GOAL-AC-29; PRJ-AC-026, PRJ-AC-037; BR-009, BR-011;
  D-03-25, D-02-17; C1, R3, R4)_
- **AC-3** Given the week of the `Clock` instant finalized by the test (`insertWeek(…, true)`,
  D-05-03), then `409 week_finalized` and nothing is written (AC-6); this wins over every Goal
  state below.
  Given only earlier weeks finalized, the update succeeds and the Event's `occurred_at` is the
  instant in the current, open week. _(story AC-3; PRG-AC-31, 40; §2.3 rule 3, 4; C14; D-05-03;
  ADR-014; D-04-30)_
- **AC-4** Given a Goal in several refusing states, or a refusing state and a wrong `version` or
  the stored value, then exactly one code answers, in this order: `week_finalized` →
  `project_archived` → `goal_archived` → `goal_completed` → `stale_write` →
  `goal_progress_unchanged`. A `403`/`404` (ADR-011) and a `400` come before all of them. _(C1;
  D-02-17, D-03-25, D-04-30; ADR-008, ADR-016 §4; epic §10 item 4)_
- **AC-5** Given an Archive Project, Archive Goal or Complete Goal running at the same time as an
  update, when both finish, then they serialize on the locks and the loser sees the committed
  state: (a) update first — Archive Project and Archive Goal then succeed, Complete is refused
  with `409 goal_progress_below_100` (C2); (b) the other action first — the update is refused
  with that state's code (`project_archived`, `goal_archived`; after Complete, `goal_completed`),
  with no Event and no Goal change from it. Never both half-applied. _(story AC-4; EPIC-02 §13
  item 7, D-02-02; PRG-AC-40; NFR-003; ADR-012; C2, R7)_
- **AC-6** Given any refusal of AC-1–AC-4 and AC-7, incl. `409 stale_write` and
  `422 goal_progress_unchanged`, then the transaction rolls back and "nothing is written" means:
  the Goal row, its Events (`progressEventsOf`) and the Workspace's week rows (`weekRowsOf`) each
  equal their pre-request snapshot — no row is added; the row `assertOpen` inserted is rolled
  back, a seeded one stays as seeded. A successful save is unchanged from US-05-02-api AC-1.
  _(PRG-AC-40; BR-017; R6)_
- **AC-7** Restore re-enables updates only when Goal and Project are both eligible. Restore
  Project leaves the Goal's `version` unchanged; Restore Goal and Reopen each raise it by 1.
  (a) Both archived, Restore Project only: the update is still `409 goal_archived` (AC-6).
  (b) Only the Project archived, Restore Project: the update with the **unchanged** Goal
  `version` is `200`. (c) Only the Goal archived, Restore Goal: the update with the `version`
  re-read after Restore Goal is `200`, with the old one `409 stale_write`. (d) Both archived,
  Restore Project then Restore Goal: the update with the `version` re-read after Restore Goal is
  `200`. _(story AC-2; PRG-AC-28; BR-009 "restore … does not restore archived Goals", BR-011;
  D-03-25; R5)_

## Out of scope

- Wording of the codes, Restore and Reopen actions, "Reload Current Progress" (US-05-03-web,
  US-05-06-web; R12).
- Finalizing a week (EPIC-08): the finalized week is seeded (D-05-03). The `weeksOfInstants` and
  timezone logic is unchanged.
- New error codes, endpoints, DTO fields, migrations, a higher isolation level (epic §10 item 6;
  R7), a new log call (R11).
- BR-029 beyond "no Event in a finalized week": Contribution, plan and Reflection locks are
  other epics. BR-016/BR-017 Event rules stay as built in US-05-02-api.
- Context items not met here: BR-009's "does not change Weekly Focus" (no progress step touches
  it), NFR-002/ADR-011 (unchanged from US-05-02-api AC-5).

## Design — api

### Endpoint and contract

`PATCH /api/v1/goals/:id/progress` (`updateGoalProgress`) is unchanged: DTOs, auth, `200`. Only
its errors grow; `409` and `Swagger` are the contract change (AGENTS.md §3.11, R10).

### Errors (ADR-008; no `fieldErrors`, no state copy; new rows marked +)

| When                                              | Domain error                          | HTTP                                  |
| ------------------------------------------------- | ------------------------------------- | ------------------------------------- |
| DTO fails; no session; another Workspace; no Goal | as US-05-02-api                       | `400`, `401`, `403`, `404`            |
| + week of the `Clock` instant finalized           | `WeekFinalizedError` (weeks contract) | `409 week_finalized`                  |
| + Project archived                                | `GoalProjectArchivedError`            | `409 project_archived`                |
| + Goal archived                                   | `GoalArchivedError`                   | `409 goal_archived`                   |
| + Goal Completed                                  | `GoalCompletedError`                  | `409 goal_completed`                  |
| `version` ≠ current; guarded write 0 rows         | `GoalStaleWriteError`                 | `409 stale_write`                     |
| Same value, current `version`                     | `GoalProgressUnchangedError`          | `422 goal_progress_unchanged` + field |

The six domain errors exist (`goals/domain/errors.ts`, `weeks/contracts`); none is added.
`goals.controller.ts` `updateProgress` maps the four new ones to `ApiErrorException(409, <code>)`
next to its existing mappings, `WeekFinalizedError` imported from `weeks/contracts` as the
Contributions controller does. Swagger `@ApiConflictResponse` description lists
`week_finalized`, `project_archived`, `goal_archived`, `goal_completed` and `stale_write`, in the
C1 order. `openapi:generate` is run; `packages/api-client/openapi.json` and `src/generated` are
committed; `test/openapi.e2e-spec.ts` passes.

### Use case `UpdateGoalProgress` — step order

`execute` keeps its signature; one `unitOfWork.run`. The steps below replace steps 2–7 of
US-05-02-api's list; steps 1 and 8–9 (load + `assertWorkspaceResource`; Event; `summaryOf`) stay.

| #   | Step                                                                                                 | Lock held after      | Throws                                    |
| --- | ---------------------------------------------------------------------------------------------------- | -------------------- | ----------------------------------------- |
| 1   | `callerWorkspace.of`, `goals.findById` (unlocked), `assertWorkspaceResource`                         | —                    | 404 / 403                                 |
| 2   | `at = clock.now()`; `weeksOfInstants([at])`; `weekLock.assertOpen(weekStart)`                        | week row, shared     | `WeekFinalizedError`                      |
| 3   | `lockOfChild`; `archived` → refuse                                                                   | Project row, `SHARE` | `GoalProjectArchivedError`                |
| 4   | loaded `goal.archived` → refuse; `goal.status === 'completed'` → refuse                              | —                    | `GoalArchivedError`, `GoalCompletedError` |
| 5   | `goal.version !== version`                                                                           | —                    | `GoalStaleWriteError`                     |
| 6   | `goal.progress === progress`                                                                         | —                    | `GoalProgressUnchangedError`              |
| 7   | `setProgress` (guarded); `null` → re-read `findById` in the same `tx`, then step 4 on it, else stale | Goal row             | as 4 and 5                                |
| 8–9 | `appendProgressEvent`; `summaryOf`                                                                   | —                    | —                                         |

- Lock order is ADR-014's: week row → Project row → Goal row (the `UPDATE` of step 7).
- Steps 5–6 move after the locks (C1, Q1). Their throw rolls the transaction back, so a stale or
  unchanged request still adds no week row (AC-6). It does now call `Clock`,
  `weeksOfInstants`, `assertOpen` and `lockOfChild`.
- Step 3 reads the live Project state, held by the lock: an Archive Project that committed first
  is seen, one that has not waits behind the lock (D-03-14, R7).
- Step 4 judges the unlocked load; a Goal that changed since is caught by step 7's guard, never
  written over. Archived before Completed (R4); Project before Goal (R3).
- Step 7 re-read: after a `null`, `findById` (committed state, `READ COMMITTED`) decides:
  `archived` → `GoalArchivedError`; `status` completed → `GoalCompletedError`; otherwise
  `GoalStaleWriteError`. The Project cannot have changed (step 3 lock), so no Project check. Same
  shape as `update-goal.ts`.
- Update the doc comment of `UpdateGoalProgress` ("the refusals run before any lock") to the new
  order.

### Port `GoalRepository.setProgress` (signature unchanged)

SQL gains `AND status = 'active' AND archived_at IS NULL` beside the existing `id`, `version` and
`progress = previousProgress` guards (`transition()`'s `WHERE` style). Still writes only
`progress`, `updated_at`, `version + 1`; 0 rows → `null`. Update its doc comment: `null` means
stale, Archived or Completed. Archive/Complete `UPDATE`s and the update contend on the Goal row;
the loser re-evaluates its `WHERE` on the committed row (`READ COMMITTED`): after an Archive or
Complete the update matches nothing (→ step 7 re-read → own code); after an update, Archive still
matches, Complete's `progress = 100` guard fails → `goal_progress_below_100` (C2).

### Domain rules

| Rule                                                    | Where                   | IDs                           |
| ------------------------------------------------------- | ----------------------- | ----------------------------- |
| Completed locks progress until Reopen                   | step 4, guard in step 7 | BR-010, PRG-AC-24, GOAL-AC-25 |
| Archived Goal / archived Project read-only for progress | steps 3–4, guard        | BR-009, BR-011, PRG-AC-26, 27 |
| No Event in a finalized week; earlier ones do not block | step 2 (`assertOpen`)   | §2.3 rule 3–4, PRG-AC-31, C14 |
| Blocking state wins over stale and unchanged            | order of steps 3–6      | D-02-17, D-03-25, C1          |
| Restore re-enables only when both are eligible          | steps 3–4 after Restore | PRG-AC-28, BR-011             |
| All-or-nothing                                          | `UnitOfWork` rollback   | PRG-AC-40, NFR-003            |

All owned by `goals`; `weeks` and `projects` are reached only through `contracts/`. No change to
`workflows/` or the module map.

### Persistence, side effects, vectors

None: no model, migration, outbox event, email or shared vector (no new input rule).

### Tests (pattern 03)

Changed existing tests (expectations that move with C1; the story adds, never loosens):

- `goals/application/update-goal-progress.spec.ts`, "refusals (AC-3, AC-4)": the stale and the
  unchanged cases now assert that `clock.now`, `weeksOfInstants`, `assertOpen`, `lockOfChild`
  ran, in that order, before the throw (as the AC-7 order test does), and that `setProgress`,
  `appendProgressEvent`, `summaryOf` did not (a new list of those three). The 404/403 cases keep
  `NOTHING_AFTER_THE_CHECKS` whole; they and "stale, not unchanged" keep their meaning.
- The fake `GoalRepository.setProgress` and `ProjectReferences` fakes gain `archived` / state
  switches; nothing else of US-05-02's tests changes.
- e2e `test/goals-progress.e2e-spec.ts` "answers 422 goal_progress_unchanged with the field error
  and writes nothing, no week row" stays as is; its `weekRowsOf` = `[]` now holds by rollback
  (AC-6). The "stale version (AC-4)" cases do not assert week rows and stay as is.

New tests:

- **unit** `update-goal-progress.spec.ts` (new describe) — AC-1/2/4: each refusal and its order
  by pairs (week + Project archived; Project + Goal archived; Archived + Completed; Completed +
  stale; Completed + unchanged; stale + unchanged); steps before the refusing one ran, `setProgress`
  and Event never; AC-2/AC-5: `setProgress` `null` re-read → archived / completed / stale; AC-3:
  `WeekFinalizedError` from `assertOpen` before `lockOfChild`.
- **int** `goals/infrastructure/prisma-goal-repository.progress.int-spec.ts` (add cases) — the
  guard: `setProgress` on an Archived and on a Completed Goal returns `null`, row unchanged.
- **int** `goals/application/update-goal-progress.lifecycle.int-spec.ts` (new, real adapters;
  `reopenGoal`, `restoreGoal` from `goals-test-module.ts`, `restoreProject` from
  `projects-test-module.ts`) — AC-6: each refusal state, `stale_write` and unchanged leave Goal
  row, Events and `weekRowsOf` equal to their snapshot; AC-1 recovery after Reopen; AC-7, one
  test each: "still refuses goal_archived after Restore Project when the Goal is archived too"
  (a), "updates with the unchanged version after Restore Project" (b), "updates with the re-read
  version after Restore Goal" (c), "updates after Restore Project then Restore Goal" (d); AC-3
  `week_finalized` (seeded rows unchanged) and "earlier week finalized succeeds" with
  `insertWeek` / `finalizeWeek`.
- **int** `goals/application/update-goal-progress.archive-race.int-spec.ts` (new) — AC-5, the
  shape of `complete-goal.archive-race.int-spec.ts` (`seedStatusGoal`, `waitsForLock`): update
  holds its locks, the other action waits, then outcome (a); other action holds uncommitted, the
  update waits, then outcome (b); for Archive Project, Archive Goal, Complete Goal. No
  `TRUNCATE`; cleanup via `cleanIdentity` (D-05-11).
  `test/support/goals-test-module.ts` gains `updateGoalProgress` (test support, not `src`).
- **e2e** `test/goals-progress.e2e-spec.ts` (add) — HTTP bodies `{ code }` for the four new
  `409`s (AC-1–AC-3), the C1 pairs (AC-4), `200` after Reopen (AC-1) and after Restore Project
  then Restore Goal (AC-7 d), and `200` with earlier weeks finalized (AC-3); each refusal asserts
  Goal row, `progressEventsOf` and `weekRowsOf` equal to their snapshot. AC-6 for stale: new test
  "answers 409 stale_write after the week lock and leaves no week row" (`weekRowsOf` = `[]`).
  The Swagger text is covered by `test/openapi.e2e-spec.ts`.

## Open points

- The code's `setProgress` already guards `progress = previousProgress`, which US-05-02's spec
  text omits; this story keeps it and adds the lifecycle guard beside it.
- US-05-03-web maps these codes to Restore/Reopen guidance; it reads them from the regenerated
  client.
- Race window (SPEC_REVIEW F4, for the owner): steps 4–6 judge the unlocked load. If a Complete
  or Archive Goal commits between the load and step 7, a request with an older `version` answers
  `409 stale_write` and one with the stored value `422 goal_progress_unchanged`, not the state's
  code; nothing is written (the guard holds, AC-5 met). This spec keeps that (option A). Option B
  — read the Goal `FOR UPDATE` after `lockOfChild` and judge steps 4–6 on it — adds a port
  method; it is not adopted without the owner.

## Feedback addressed

- **F1:** AC-6 defines "nothing is written" as Goal row, Events and `weekRowsOf` equal to their
  pre-request snapshot; AC-1–AC-3 refer to it; tests say "equal to their snapshot".
- **F2:** new AC-7 (a)–(d) for PRG-AC-28, each with a lifecycle int test title, (d) also e2e.
  Restore Project leaves the Goal `version` (`setArchivedAt` updates `app.projects` only);
  Restore Goal and Reopen raise it.
- **F3:** false claim removed; new e2e test for `409 stale_write` with no week row; the existing
  422 test named, now holding by rollback; the lifecycle int spec asserts both.
- **F4:** not decided here: the race window is stated under Open points (option A), B left to the
  owner.
- **F5:** changed unit cases assert the four steps in order before the throw.
