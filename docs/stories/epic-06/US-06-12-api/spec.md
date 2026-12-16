---
artifact_type: specification
story: US-06-12-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-12-16T11:24:32Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-06/US-06-12-api/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-12-api/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-12-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-11-api/spec.md, version: 2 }
feedback:
  - { at: 2026-12-16T11:23:42Z, from: SPEC_REVIEW, key: changes_required }
---

# US-06-12-api — Keep saved plans untouched by Project, Goal, progress and Contribution changes

## Summary

A test-only story (as US-05-05-api). One new e2e file proves, over HTTP, that Project and Goal
lifecycle and edit operations, progress updates and Contribution writes never change a stored plan:
its four tables, the plan read and History bodies (stored parts), and the order. Every operation
runs against an open week and against a finalized week W that holds v1 and v2. It adds no
endpoint, DTO, error, migration or production code (R1, R9); it closes D-02-03, D-02-04, D-03-05
and D-05-04 (D-06-03).

## Acceptance criteria

- **AC-1** Given a plan with v1 and v2 for week W (two Focus Goals in two Projects), when a
  Project of a Focus Goal is archived, restored (Goal archived under it stays archived, BR-011:
  Project first) or gets a new priority, then `planFullRowsOf` of the Workspace is deep-equal
  before and after; the plan read and History keep their stored parts and show the Goal with its
  live `project.archived`; Restore adds or removes no Goal or version. A Project priority `PATCH`
  changes the values of `GET /focus/expected-attention` for the plan's Goals and nothing stored.
  Each operation has one case in the open week and one against finalized W (C1). _(PRJ-AC-021,
  027, 028, 032, 034, 041; WF-AC-13, 35; BR-009, BR-011; FR-014, FR-031; D-02-03, D-02-04; C1, C5)_
- **AC-2** Given the same plan, when a Focus Goal is archived, restored, completed (at 100%),
  reopened or edited (name, then priority), then `planFullRowsOf` is deep-equal before and after;
  the Goal stays in the plan read and in every version of History with its stored allocation and
  its live `completed` / `archived`; a Goal `PATCH` of its priority changes Expected and nothing
  stored. One case per operation, open week and finalized W. _(GOAL-AC-31, 32, 36; WF-AC-35;
  BR-010, BR-022; D-03-05; C1, C5)_
- **AC-3** Given the same plan, when a Focus Goal's progress is updated (value changed), then
  `planFullRowsOf`, the plan read, History and `GET /focus/expected-attention` are all equal
  before and after; the Goal's own progress changed. One case in the open week, one against
  finalized W. _(PRG-AC-34; BR-016; D-05-04, D-06-03; C1)_
- **AC-4** Given a Contribution added, edited (minutes) or deleted through `POST` / `PATCH` /
  `DELETE /contributions` in the open week, then `planFullRowsOf` is equal after each write and
  `GET /analytics/weeks/{W}/attention` shows the changed `trackedMinutes`. Given finalized W, the
  same three writes dated at W + 1 succeed and leave W's rows equal, while add, edit and delete of
  a Contribution dated in W answer `409 week_finalized` and leave both W's rows and the
  Contributions rows equal. _(WF-AC-28, 39; BR-015, BR-029; D-06-02; C1)_
- **AC-5** Given a plan with v1 and v2, then in the OpenAPI document every path under
  `/focus/plans` offers only `get`, `post` and `put`, and every path ending in `/versions` only
  `get`; `PATCH` and `DELETE` on `/focus/plans/{W}/versions/1` answer `404 route_not_found`; the
  plan rows are equal after each probe. _(WF-AC-13, 19; C4)_

Every AC also compares one bystander Workspace's `planFullRowsOf` (a confirmed plan of its own)
before and after, equal (C3, NFR-002).

## Out of scope

- New endpoints, DTOs, errors, migrations, shared vectors (R9); production code (R1): if a case
  fails on its first run it is a defect to report, not a reason to bend the test.
- Changes to the tests of US-06-05-api and US-06-11-api (C2); their overlap is deliberate (C2).
- Finalization and Reflection data (EPIC-08); a profile timezone change (D-06-02).
- Progress Events, which are never read by a plan (BR-024); account deletion (BR-029 exception).
- Sources not met here: FR-035 and the web warnings (US-06-03-web, US-06-07-web); the rewrite of
  the order by an order-only save (US-06-07-api; D-06-11, D-06-16).
- NFR-003 (concurrency, "finalized history cannot be modified by a race"): every case here is
  sequential. Stale plan writes are proven by US-06-02-api and US-06-07-api (both carry NFR-003);
  the race with finalization rests on the ADR-014 "assert open" shared row lock each mutation
  takes, and finalization itself with its lock is EPIC-08 (`workflows/week-finalization/`).
- `module-map.md`, pattern index entries: at HUMAN_ACCEPTANCE, not by a stage.

## Design — api

### Endpoints, DTOs, errors, authorization

None added. Existing calls used (all `SessionGuard`, `Authorization: Bearer`):

| Purpose            | Call                                                                                                                                             |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| Plan v1, v2        | `POST /focus/plans/{W}` (`version: 0`), `PUT /focus/plans/{W}` (`version: 1`, new allocations)                                                   |
| Reads              | `GET /focus/plans/{W}`, `GET /focus/plans/{W}/versions`, `GET /focus/expected-attention?goalId=…&goalId=…`, `GET /analytics/weeks/{W}/attention` |
| Project operations | `POST /projects/:id/archive`, `…/restore`, `PATCH /projects/:id` (`name`, `priority`, `version`)                                                 |
| Goal operations    | `POST /goals/:id/archive`, `…/restore`, `…/complete`, `…/reopen`, `PATCH /goals/:id`, `PATCH /goals/:id/progress`                                |
| Contributions      | `POST /contributions` (with `requestId`), `PATCH /contributions/:id` (with `version`), `DELETE /contributions/:id`                               |

Expected statuses and codes: `200`/`201`/`204` as each endpoint documents; the only refusals
asserted are `409 week_finalized` (AC-4) and `404 route_not_found` (AC-5), in the ADR-008 format.
Bodies of Goal and Project `PATCH` (required fields) are read from their DTOs by the test writer.

### Test fixture — `test/support/weekly-plan-fixtures.ts` (extended)

`planFullRowsOf(workspaceId): Promise<PlanFullRows>` (new, beside `planRowsOf`, which stays):
`SELECT *` of `app.weekly_plans`, `app.weekly_plan_versions`, `app.weekly_plan_version_goals`,
`app.weekly_plan_goal_positions` for the Workspace, each ordered by `id`; the table-existence guard
and empty form of `planRowsOf`; timestamps and `id`s kept as the driver returns them (the model:
`contributionFullRowsOf`, `progressEventFullRowsOf`). `PlanFullRows` has one array per table.

### Test file — `test/focus-plan-independence.e2e-spec.ts` (new, the only new test)

Modelled on `test/goals-progress-independence.e2e-spec.ts`: `createE2eApp` with `FakeClock` and
`FakePasswordHasher`, `cleanIdentity` after each case, `weekCaller`, `getWith`.

- Clocks: open case `2026-03-18` (Wednesday), W = `2026-03-16`; finalized case moves the clock
  to `2026-03-25` (Wednesday of W + 1 = `2026-03-23`), on or after every W + 1 Contribution date
  (R8). Contribution dates: `2026-03-17` (in W), `2026-03-24` (in W + 1).
- Seed by fixtures (C2): Project A (P1) with Goal A (P2, progress 100) and Project B (P2) with
  Goal B (P2, progress 40), all Active (`insertProject`, `insertGoal` / `seedGoal`); Expected
  `[55, 45]`. Plan, v2 and every operation go through HTTP (story Notes).
- Plan (at `2026-03-18`): `POST` v1 Goals A 60, B 40; `PUT` v2 order B, A with B 30, A 70, so
  the Original differs from the Current and positions are not the creation order.
- **Open base**: seed, v1 and v2 at `2026-03-18`; the clock stays; W is current and open.
- **Finalized base** (R6, R7): v1 and v2 as above at `2026-03-18`; `POST` Contribution C_W
  (Goal A, `2026-03-17`, 30 min); clock → `2026-03-25`; sign in again over `/auth/sign-in`
  (pattern 03: set the clock before signing in); `finalizeWeek(workspaceId, W)`. Then the row's
  setup and operation run at W + 1. W's reads use `GET …/plans/2026-03-16`.
- **Snapshot point**: per row, after the base and the row's setup, right before the operation:
  `planFullRowsOf` (caller and bystander), plan read, History, Expected (`goalId` A and B) and,
  for Contribution rows, `contributionFullRowsOf` and the attention read. Compared after it.
- Case table (`it.each`, each row once with `open` and once with `finalized`; Goal = Goal A unless
  named):

| #   | Operation (AC)                | Setup after the base, before the snapshot                     | Operation                                                     | Live field / value asserted after                  |
| --- | ----------------------------- | ------------------------------------------------------------- | ------------------------------------------------------------- | -------------------------------------------------- |
| 1   | Project archive (AC-1)        | —                                                             | `POST /projects/A/archive`                                    | `project.archived: true` on Goal A                 |
| 2   | Project restore (AC-1)        | archive Goal A, then archive Project A (BR-011)               | `POST /projects/A/restore`                                    | `project.archived: false`, Goal A `archived: true` |
| 3   | Project priority (AC-1, C5)   | —                                                             | `PATCH /projects/A` priority P3 (name, `version` as read)     | Expected `[55, 45]` → `[44, 56]`                   |
| 4   | Goal archive (AC-2)           | —                                                             | `POST /goals/A/archive`                                       | `archived: true`                                   |
| 5   | Goal restore (AC-2)           | archive Goal A, archive Project A, restore Project A (BR-011) | `POST /goals/A/restore`                                       | `archived: false`                                  |
| 6   | Goal complete (AC-2)          | —                                                             | `POST /goals/A/complete`                                      | `completed: true`                                  |
| 7   | Goal reopen (AC-2)            | complete Goal A                                               | `POST /goals/A/reopen`                                        | `completed: false`                                 |
| 8   | Goal name edit (AC-2)         | —                                                             | `PATCH /goals/A` new name, same priority                      | new `name`                                         |
| 9   | Goal priority edit (AC-2, C5) | —                                                             | `PATCH /goals/A` priority P3, same name                       | Expected `[55, 45]` → `[47, 53]`                   |
| 10  | Progress update (AC-3)        | —                                                             | `PATCH /goals/B/progress` 40 → 60                             | Goal B progress 60; Expected equal                 |
| 11  | Contribution add (AC-4)       | —                                                             | `POST` Goal A, 20 min, dated `03-17` open / `03-24` finalized | `trackedMinutes` +20 for that week                 |
| 12  | Contribution edit (AC-4)      | `POST` C (Goal A, 30 min, `03-17` open / `03-24` finalized)   | `PATCH` C minutes 45                                          | `trackedMinutes` +15                               |
| 13  | Contribution delete (AC-4)    | as row 12                                                     | `DELETE` C                                                    | `trackedMinutes` −30                               |
| R1  | refused add in W (AC-4)       | finalized base only                                           | `POST` Goal A dated `2026-03-17`                              | `409 week_finalized`; Contribution rows equal      |
| R2  | refused edit in W (AC-4)      | finalized base only                                           | `PATCH` C_W minutes 45                                        | as R1                                              |
| R3  | refused delete in W (AC-4)    | finalized base only                                           | `DELETE` C_W                                                  | as R1                                              |

13 operations × 2 = 26 cases, plus R1…R3 and the AC-5 checks. Expected values follow
`expectedAttentionOf` (weights: Project 40%, Goal 60%; P1 3, P2 2, P3 1) for Goals A, B in
that order; the attention read is of the Contribution's week (W open, W + 1 finalized).

- **"Unchanged"** (C3): `planFullRowsOf` deep-equal before/after; the plan read and History
  bodies with their live fields (`name`, `completed`, `archived`, `project`) removed deep-equal
  before/after (so `version`, `originalVersion`, `confirmedAt`, Goal IDs, `plannedAttention`,
  totals and order are checked) — and the live fields themselves are asserted to show the new
  state (e.g. `archived: true`) so the check proves the read saw the change; the bystander
  Workspace's `planFullRowsOf` equal.
- Verified by `grep`: `postGoalAction`, `seedGoal`, `snapshotOf` (`goal-transition-e2e.ts`),
  `insertProject`, `expectedAttentionOf`, `finalizeWeek`, `weekRowsOf`, `getWith`, `weekCaller` exist; `route_not_found`
  probe form as in `goals-progress-independence.e2e-spec.ts` "%s of an Event answers 404
  route_not_found and changes nothing (AC-4)".

### Persistence, side effects, shared vectors

No model, migration or index change; no outbox event; no shared vectors (no validation rule).

## Open points

- Whether `planFullRowsOf` needs its own test: it is exercised by every case, and a wrong
  fixture shows as a failing equality; the plan decides.
- Cases overlap US-06-11-api AC-6 (Contribution in an open week, int level) and US-06-05-api AC-3
  (priority by SQL): deliberate, over HTTP (C2).
- 26 operation cases plus R1…R3 share one seeded base per case; the plan may group the base in a
  helper but each case still starts from a fresh Workspace.

## Tests (for plan and test stages)

- **e2e** `test/focus-plan-independence.e2e-spec.ts` (new): AC-1 (3 operations × 2), AC-2 (6
  operations × 2), AC-3 (× 2), AC-4 (3 writes open, 3 at W + 1, 3 refusals in
  W), AC-5 (OpenAPI methods, `PATCH` and `DELETE` probes).
- No unit or int test; no change to any existing test; `openapi.e2e-spec.ts` is not touched
  (AC-5 reads the document in the new file, as US-05-05-api did).

## Feedback addressed

| Finding | Change                                                                                                                                                                                                     |
| ------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1      | Finalized case moves the clock to `2026-03-25` (Wednesday of W + 1), after the W + 1 Contribution date `2026-03-24`; sign-in after the move.                                                               |
| F2      | Open base, finalized base and the snapshot point (after base and row setup, right before the operation) stated; a case table gives each row's setup, operation and asserted live value; count fixed to 26. |
| F3      | Out of scope names the order-only save as US-06-07-api (D-06-11, D-06-16).                                                                                                                                 |
| F4      | NFR-003 named Out of scope: stale writes in US-06-02-api / US-06-07-api, the ADR-014 shared lock, finalization in EPIC-08.                                                                                 |
| F5      | Taken: priorities seeded (A: P1/P2, B: P2/P2) and Expected before/after stated per priority row (`[55, 45]` → `[44, 56]`, `[47, 53]`).                                                                     |
