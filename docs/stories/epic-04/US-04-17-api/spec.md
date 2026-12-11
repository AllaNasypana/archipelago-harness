---
artifact_type: specification
story: US-04-17-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-11T08:10:00Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-04/US-04-17-api/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-17-api/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-17-api/clarification.md, version: 1 }
---

# US-04-17-api — Keep Goal and Project lifecycle apart from Contributions

## Summary

One HTTP e2e file proves, against the delivered endpoints, that Contribution Create / Edit / Delete
never change the Goal, and that Goal and Project lifecycle and edit operations never change
Contributions (open or finalized weeks). No endpoint, DTO, migration, error code or production
code is added (C4, R7).

## Acceptance criteria

- **AC-1** Given an Active Goal (progress 50) and a Completed Goal (progress 100) in an Active
  Project, when a Contribution is created, edited or deleted through its endpoint (Edit and Delete
  also on the Completed Goal's Contribution), then the Goal row (every column, incl. `progress`,
  `version`, `status`, `archived_at`, `updated_at`) and its `goal_transitions` list are deep-equal
  to the snapshot taken before the call. _(CON-AC-31 in part, D-03-05, D-04-10, BR-016, BR-014 D24, C2)_
- **AC-2** Given a Goal with one Contribution in an open week and one in a seeded finalized week,
  when the Goal is archived, restored, completed (seeded `progress: 100`), reopened or edited
  (`PATCH`, new name), then every Contribution row of the Goal (all columns incl. `created_at`,
  `updated_at`, `version`) is deep-equal to its snapshot after each call. _(GOAL-AC-36, D-03-05, BR-010, C1, C2, C3)_
- **AC-3** Given an Active Project whose Goal has one Contribution in an open week and one in a
  seeded finalized week, when the Project is archived, restored or edited (`PATCH`, new name), then
  every Contribution row of its Goals is deep-equal to its snapshot after each call; and after
  Restore the finalized Contribution still answers `409 week_finalized` to Edit and to Delete and
  stays deep-equal. _(PRJ-AC-028, PRJ-AC-034, PRJ-AC-041, CON-AC-28, BR-009, BR-015, D-02-04, C1, C2, C3)_
- **AC-4** In AC-1 to AC-3 every operation also leaves the rows of a bystander Workspace (one
  Goal, its `goal_transitions`, one Contribution) deep-equal, compared once per AC. _(NFR-002, C5)_

AC-4 is the clarification's C5 (a guard, no new 403 test: R8).

## Out of scope

- Progress Events: none exist before EPIC-05, which finishes CON-AC-31 (BR-017, D-04-10, EPIC-04 §1).
- A Finalize action racing a Contribution mutation (EPIC-08); `weeks` rows are seeded (D-04-10, ADR-014).
- New endpoints, DTOs, migrations, error codes, int-specs, 403 tests (ADR-011 tests already exist per endpoint).
- BR-011 blocking rules and `409` codes of Goal/Project transitions: owned by their stories.

## Design — api

| Section        | Content                                                                                                                                                                                                                                                  |
| -------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Endpoints      | None added. Driven: `POST/PATCH/DELETE /api/v1/contributions[/:id]`; `POST /api/v1/goals/:id/{archive,restore,complete,reopen}`, `PATCH /api/v1/goals/:id`; `POST /api/v1/projects/:id/{archive,restore}`, `PATCH /api/v1/projects/:id`                  |
| Request DTO    | None added. Bodies: Contribution `{ goalId, date, durationMinutes, note?, requestId }`; Edit `{ date, durationMinutes, note?, version }`; Goal / Project PATCH `{ name, …, version }` read from the current row; transitions have no `version` (ADR-012) |
| Response DTO   | None. Assertions read the database, not the response body; each call must answer 2xx (status asserted so a rejected call cannot pass as "unchanged")                                                                                                     |
| Errors         | None added. Only `409 week_finalized` is asserted, for Contribution Edit and Delete after Project Restore (AC-3)                                                                                                                                         |
| Authorization  | One caller (`weekCaller`) owns the main Workspace; the bystander is a second `weekCaller`. No cross-Workspace 403 test (R8)                                                                                                                              |
| Domain rules   | No rule is added. Verified: `contributions` reaches the Goal only via `ContributionGate` → `goals` `lockForNew` / `lockForExisting` (`FOR SHARE`, no `UPDATE`); Goal and Project repositories never write `app.contributions` (R1, R2)                   |
| Persistence    | No schema change. Snapshots: Goal row `SELECT *` (`goalRowsOf`) + `goalTransitionsOf`; Contribution rows via a new full-row helper (below)                                                                                                               |
| Side effects   | None                                                                                                                                                                                                                                                     |
| Shared vectors | None (no validation rule)                                                                                                                                                                                                                                |

### Test file and helpers

- **New** `apps/api/test/contributions-lifecycle.e2e-spec.ts`; setup as in
  `contributions-delete.e2e-spec.ts` (`createE2eApp`, `FakeClock` at 2026-03-18T12:00Z, `weekCaller`,
  `cleanIdentity` after each test). Open week: Contribution dated 2026-03-10; finalized week:
  Contribution dated 2026-03-03, week `2026-03-02` seeded with `insertWeek(…, true)`; the open week
  `2026-03-09` seeded with `insertWeek(…, false)` if the delete spec does so. Contributions seeded
  with `insertContribution`; Goals with `insertGoal` (`progress: 100` for Complete and Completed
  seeds; `status: 'completed'` for the Reopen seed; `archived: true` for the Restore seed).
- **Add** to `test/support/contribution-fixtures.ts` one additive helper
  `contributionFullRowsOf(workspaceId)`: `SELECT *` with `date` as `to_char(date, 'YYYY-MM-DD')`,
  ordered `created_at, id`. `contributionRowsOf` stays unchanged (existing tests use it).
- Snapshot-compare pattern: `before = await snapshot(); call → expect 2xx; expect(await snapshot()).toEqual(before)`
  where the snapshot is Goal row + history (AC-1, AC-4) or Contribution full rows (AC-2, AC-3, AC-4).
  Reuse `goalRowsOf`, `goalTransitionsOf`, `postGoalAction`, `seedGoal`, `insertProject`, `getWith`.
- **Scenario table** (one `it` each; seed → operation → compared snapshot):

| #   | AC   | Seed                                                | Operation                                                                                                          | Compared (besides bystander)  |
| --- | ---- | --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ | ----------------------------- |
| 1   | AC-1 | Active Goal, progress 50                            | `POST /contributions`                                                                                              | Goal row + history            |
| 2   | AC-1 | Active Goal, progress 50, one Contribution          | `PATCH /contributions/:id`                                                                                         | Goal row + history            |
| 3   | AC-1 | Active Goal, progress 50, one Contribution          | `DELETE /contributions/:id`                                                                                        | Goal row + history            |
| 4   | AC-1 | Completed Goal, progress 100, one Contribution      | `PATCH` then `DELETE` it (BR-014 D24)                                                                              | Goal row + history            |
| 5   | AC-2 | Active Goal, open + finalized Contribution          | `POST /goals/:id/archive`                                                                                          | both Contribution rows        |
| 6   | AC-2 | Archived Goal, same Contributions                   | `POST /goals/:id/restore`                                                                                          | both                          |
| 7   | AC-2 | Active Goal, progress 100, same                     | `POST /goals/:id/complete`                                                                                         | both                          |
| 8   | AC-2 | Completed Goal, progress 100, same                  | `POST /goals/:id/reopen`                                                                                           | both                          |
| 9   | AC-2 | Active Goal, same                                   | `PATCH /goals/:id` (name, current version)                                                                         | both                          |
| 10  | AC-3 | Active Project, Goal, open + finalized Contribution | `POST /projects/:id/archive`                                                                                       | both                          |
| 11  | AC-3 | Archived Project, same                              | `POST /projects/:id/restore`, then `PATCH /contributions/:id` and `DELETE /contributions/:id` on the finalized one | both; `409 week_finalized` ×2 |
| 12  | AC-3 | Active Project, same                                | `PATCH /projects/:id` (name, current version)                                                                      | both                          |

AC-4: every row also takes the bystander snapshot (Goal row + history + Contribution full rows,
seeded once in the same test file) before and after, in rows 1, 5 and 10 at minimum (one per AC;
rows 2 to 4 may share the AC-1 comparison when the test chains them).

- Expected first run: all tests pass (A1); TEST_FIRST records that as expected and adds no code to
  make a test fail. A failing test names a defect, fixed in the module owning the written table (R7).
- Contribution Edit test data stays in its week (same-week date change or only `durationMinutes`)
  to avoid the cross-week rules; Create uses the open week and a fresh `requestId` (`randomUUID`).

## Open points

- CON-AC-28 after Goal Restore is already covered by `contributions-update.e2e-spec.ts`
  (`week_finalized` wins when the week is finalized); row 11 is the Project Restore case that no
  existing spec covers (`projects-restore.e2e-spec.ts` does not mention Contributions).
- The plan decides whether the 12 rows are parametrized (`it.each`) or separate tests and the
  helper name `contributionFullRowsOf`.
