---
artifact_type: specification
story: US-08-08-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-12-26T11:08:58Z
produced_by: spec-writer
inputs:
  - { path: docs/stories/epic-08/US-08-08-api/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-08-api/context.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-08-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-06-api/spec.md, version: 2 }
feedback:
  - { at: 2026-12-26T11:07:59Z, from: SPEC_REVIEW, key: changes_required }
risk: high
---

# US-08-08-api — Finalize a past week in one transaction

## Summary

A signed-in user closes a past week for good with one `POST` without a body. In one transaction the
week is checked, locked exclusively and marked finalized with its time; a repeat answers the first
time and changes nothing. It is the first code that sets `weeks.finalized_at`, in the new workflow
`week-finalization`.

Terms: **reviewable week** = a past week from the first week of use on (BR-028, `ReviewableWeek`).
**Mark** = `finalized_at` set on the week row.

## Acceptance criteria

- **AC-1** Given a pending reviewable week, when it is finalized, then the week is marked with its
  time in one transaction, its answers row is unchanged and still read as before, and the answer is
  `200` with the week as the overview gives it: `status: "finalized"` and `finalizedAt`. The time is
  read once the exclusive lock is held. Goals, their Progress Events, Contributions and plans stay as
  they were. _(WR-AC-18, WR-AC-29, PRG-AC-33, PRD §11, BR-029, D21, ADR-006, ADR-014, D-08-10,
  D-08-15, D-08-16, C1, R5)_
- **AC-2** Given the current week, a future week or a week before the first week of use, or a `week`
  that is not a Monday date, then finalizing is refused with `400 validation_failed` and nothing is
  stored, no week row included. _(WR-AC-03, WR-AC-47, WR-AC-48, BR-028, D01, D60,
  D61, D-08-12)_
- **AC-3** Given an older week still pending, no confirmed plan, no Contributions or no answers, alone
  or together, then the week is finalized as in AC-1. A week without an answers row gets none, and
  the older week stays pending. _(WR-AC-20, WR-AC-36, WR-AC-37, WR-AC-38, WF-AC-31,
  D08, D11, D12, D28, D-06-02, D-08-16)_
- **AC-4** Given a finalized week, when Finalize is repeated, or two calls run at once, then each
  answers `200` with the first status and time, and the repeat writes nothing. No endpoint reopens a
  week. _(WR-AC-30, WR-AC-35, NFR-003, D23, D27, ADR-016 §4, BRD D30)_
- **AC-5** Given any step of the transaction fails, then all of it is rolled back: the week is still
  pending, a week row that did not exist does not exist, and the answers row with its `version` is
  unchanged. A later call can finalize the week. _(WR-AC-32, WR-AC-33, D24)_

## Out of scope

| What | Where it belongs |
| --- | --- |
| The confirmation dialog and its list of locked data, success and Finalized page state, Retry Finalization, re-reading the status after an unclear failure, No Confirmed Plan / No Actual Data, Finalize disabled while unsaved (FR-043, §6, §7.2, §12, web halves of WR-09, WR-10, WR-11, WR-14) | web stories of EPIC-08 |
| Dropping an invalid `?week=` from the URL (web half of WR-AC-47) | web stories of EPIC-08 |
| What a confirmation covers, the request body, the refusal of a stale confirmation, draft revision and coherent snapshot (BR-029, D32, §7.2, D-08-05, ADR-016 §4 last item) | US-08-09-api; no web story calls the endpoint before it (D-08-01) |
| Finalize against a change of Contributions, progress, plan or answers at the same time (D-08-06 item 2) | US-08-09-api |
| The review kept as it was at the finalization (D-08-02, D-08-06 item 3) | US-08-10-api |
| The refusals of the other modules on a really finalized week, its plan versions (BR-029, D10, D-08-06 items 2 and 4) | US-08-11-api; the existing callers of `WeekLock.assertOpen` are unchanged by this story |
| Removal with the account (FR-046, D10 exception) | the account deletion story |
| A blank answers row, a copy of the answers, a reopen endpoint, an outbox event, a log line | none: D-08-15, D-08-16, D27, D23, R8 |

## Design — api

### Endpoints

| Method and path | `operationId` | Auth | Success |
| --- | --- | --- | --- |
| `POST /api/v1/reflections/weeks/{week}/finalize` | `finalizeWeek` | `SessionGuard` | `200` (`@HttpCode(200)`), for the first call and a repeat |

The controller is in `src/workflows/week-finalization/`. OpenAPI: tag `reflections`, no request body,
exactly `200`, `400` and `401`.

### Request DTO

Path: the existing `WeekReviewParamsDto` (`week`: `calendar_date`, `monday`). No body (C2): the handler
declares none, so a JSON body that is sent is not read, as on `POST /projects/{id}/archive`.

### Response DTO

The existing `PastWeekResponseDto`, no new class: `weekStart`, `weekEnd`, `timeZone`,
`status` (always `finalized` here), `finalizedAt` (never `null` here; ISO 8601 UTC, milliseconds).

### Errors

Body per ADR-008. There is no `403`, `404` or `409` (R2).

| ID | Status, code | When | `fieldErrors` |
| --- | --- | --- | --- |
| E1 | `401 session_invalid` / `session_expired` | the guard refuses | none |
| E2 | `400 validation_failed` | `week` is not a date / not a Monday | `week: ["calendar_date"]` / `["monday"]` |
| E3 | `400 validation_failed` | `week` is the current week, a later one or one before the first week of use | `week: ["week_not_reviewable"]` |
| E4 | `500 internal_error` | the Workspace has no timezone entry, or a step fails unexpectedly | none |

Precedence: E1, E2, E3, then the state of the week. So a finalized row of a week before the first week
of use answers E3, not `200` (R4).

### Authorization

| Question | Answer |
| --- | --- |
| Who | any signed-in user, for their own Workspace (NFR-002) |
| Workspace | `CallerWorkspace.of(principal.userId, tx)` inside the Unit of Work (ADR-011, pattern 08); none is accepted from the request |
| Another Workspace | not addressable: a week is a date, and every statement filters by the resolved `workspaceId` |

### Domain rules

| Rule | Owner |
| --- | --- |
| Which weeks can be finalized (BR-028, D-08-12) | `reflections`: `ReviewableWeek`, unchanged, now published |
| The finalized state, its lock and its time (BR-029, ADR-014) | `weeks`: new service, below |
| One transaction, the order of the steps (AGENTS.md §3 rule 9) | `workflows/week-finalization` |
| A finalized week is not written again and cannot be reopened (D23, D27) | the workflow marks only an open week; no contract of `weeks` clears the mark |

### Use case

`FinalizeWeek` in the workflow: one `UnitOfWork.run`, in this order.

| Step | Contract | Result |
| --- | --- | --- |
| 1 Workspace | `CallerWorkspace.of` | `workspaceId` |
| 2 Eligibility | `ReviewableWeek.of` | the week, or `WeekNotReviewableError`; before step 3, which creates a missing week row |
| 3 Exclusive lock | `WeekFinalization.lock` | the stored time, or `null` for an open week |
| 4 Mark, only when step 3 gave `null` | `WeekFinalization.mark` | the time written |

It returns a `PastWeekItem` with the time of step 3 or 4. The `bounds` that `ReviewableWeek` also
gives are not part of it.

**Contracts**

| Module | Change |
| --- | --- |
| `weeks` | new `WeekFinalization` in `application/`, exported by `contracts/` and `WeeksModule`: `lock(ref: { workspaceId, weekStart }, tx): Promise<Date \| null>` and `mark(ref, tx): Promise<Date>`. Apart from `WeekLock`, which every mutating module injects: only this workflow marks a week (ADR-014) |
| `weeks` | `mark` reads `Clock` itself and is called after `lock`, so the workflow reads no clock (as `ProjectLifecycle`) |
| `reflections` | `contracts/index.ts` publishes `ReviewableWeek`, `WeekNotReviewableError`, `WeekReviewParamsDto`, `PastWeekResponseDto` and the type `PastWeekItem`; `ReflectionsModule` exports `ReviewableWeek`. It writes nothing (D-08-16) |
| Workflow controller | maps `WeekNotReviewableError` to E3 itself, as the `project-archiving` controller maps its errors; every other error is rethrown |

`WeekFinalizationModule` imports `DatabaseModule`, `IdentityModule`, `WorkspacesModule`, `WeeksModule`
and `ReflectionsModule`, and is registered in `AppModule`. No module imports it.

### Persistence

No migration, table, column or index: `weeks.finalized_at timestamptz(3)` and the unique key
`(workspace_id, week_start)` exist. `WeekRepository` gains two methods; raw SQL, since `week_start` is
a calendar date (pattern 06).

| Method | Statement |
| --- | --- |
| exclusive lock | `INSERT … ON CONFLICT (workspace_id, week_start) DO NOTHING`, then `SELECT finalized_at … FOR UPDATE` |
| mark | `UPDATE app.weeks SET finalized_at = <time> WHERE workspace_id, week_start` match `AND finalized_at IS NULL` |

| Question | Answer |
| --- | --- |
| Why not `assertOpen` first | two finalizers that each hold `FOR SHARE` would deadlock on the upgrade (R3) |
| Two calls at once | the second waits until the first transaction ends (at the insert or at `FOR UPDATE`, depending on how far the first got), then reads the committed time and writes nothing |
| Mark touches no row | cannot happen: the state was read under the lock still held. So there is no re-read (ADR-016 §4); the adapter throws, as `lockShared` does for a missing row |
| Version | `weeks` has none; nothing to raise (ADR-012) |
| Lock order | the week row is the only row the use case locks itself; the deferred trigger updates the Workspace row at commit, last (pattern 06) |
| Work | a fixed number of statements; no Contribution, plan, Goal or answers row is read (R9) |

### Side effects

- No outbox event and no log call. Nothing reads or logs an answer (NFR-004).
- The existing trigger `weeks_bump_workspace_revision` (migration
  `20261214160100_bump_workspace_revision`) raises the Workspace revision with the finalization. A
  repeat and a refusal write no row and leave it as it is (`workspace-revision-triggers.int-spec.ts`,
  "leaves the revision unchanged when no row is written, then raises it for a row (AC-1)").
- The checklist's "rises once" (R7) is not kept as a number: the trigger runs per row event, so a week
  without a row (insert, then mark) raises it by two. The revision only tells that something changed.

### Shared vectors

None: no new validation rule (R12).

## Tests

| Case | Level | The test asserts |
| --- | --- | --- |
| AC-1: a week with answers | e2e | `200`; the body is exactly the five fields with `finalized` and the clock's time; `GET /reflections/weeks` gives an equal item for the week; the answers row is unchanged, and the answers read gives the same body as before; the revision differs from before |
| AC-1: nothing else changes (WR-AC-18, PRG-AC-33, PRD §11) | e2e | a week with a plan, a Contribution, a Goal with a Progress Event and answers: after the `200` all these rows equal their snapshot |
| Request DTO: a body is not read (C2) | e2e | a pending week finalized with a JSON body that holds `version` and an unknown key: `200` with the same five fields as without a body, `finalized` and the clock's time |
| AC-1: time read under the lock | integration | another transaction holds the shared lock (`WeekLock.assertOpen`) of an existing week row; the finalization waits; the clock moves, the holder ends; the stored and returned time is the later one |
| AC-2, E3 | e2e | the current week, a future week, and a week before the first one that holds a Contribution: each `400` with its Errors row; no week row exists afterwards and the revision is unchanged |
| E2 | e2e | a value that is no date and a Tuesday: each `400` with its Errors row; no week row |
| AC-2: precedence E3 over the state | e2e | a finalized row of a week before the first one: `400` with `week_not_reviewable`; the row is unchanged |
| AC-2: which weeks are reviewable | unit, existing | `reviewable-week.spec.ts`, "refuses %s (AC-4)" |
| AC-3: bare week, out of order | e2e | no plan, Contribution or answers, and an older week pending: `200`; no answers row exists, the answers read gives three empty strings and `version` 0; the overview shows the older week `pending`; then the older week is finalized too |
| AC-4: repeat | e2e | the clock moves between two calls (less than the access-token lifetime): both bodies are equal, with the first time; the week row and the revision after the second call are those after the first |
| AC-4: two at once, week row there | integration | the first call is held open after its mark; the second, with a later clock, waits for a lock; released, both resolve with the first time; one week row with that time |
| AC-4: two at once, no week row yet | integration | the same, and the second waits while the row of the first is not committed |
| AC-4: no reopen | e2e (`test/openapi.e2e-spec.ts`) | the operations other than `get` whose path has `{week}`, or lies outside `/auth`, `/account`, `/projects`, `/goals` and `/contributions`, are exactly: `POST` finalize and `PUT` answers of `/reflections/weeks/{week}`, `POST` and `PUT` `/focus/plans/{week}`. So an added one fails, whatever its name, method or path |
| AC-5: no week row before | integration | the real mark writes, then throws: the same error is rethrown; no week row exists, the answers row and its `version` equal their snapshot; a second call without the failure finalizes the week |
| AC-5: an open week row before | integration | the same failure: the row is there and open, the answers row unchanged |
| Authorization | e2e | two users with the same Monday, one finalizes: the overview of the other shows it `pending`, and no week row of the other exists |
| E1, and its precedence over E2 | e2e | no token and a garbage token, with a Tuesday as `week`: `401 session_invalid`. `session_expired` is the guard's own case: `test/session-guard.e2e-spec.ts`, "lets a JWT through 1 ms before the absolute deadline and answers 401 session_expired at it (AC-3, C4)" |
| E4 | e2e | a Workspace without a timezone entry: `500` with only `internal_error`, no week row |
| Contract | e2e (`test/openapi.e2e-spec.ts`) | `finalizeWeek`: tag, required path `week`, no `requestBody`, exactly `200`, `400`, `401`; the `200` is `PastWeekResponseDto`, the others `ApiError` |

Notes on the levels:

- AC-3 "alone": no step reads a plan, Contributions, answers or another week, so no single absence has
  its own branch. The bare week and the full week of AC-1 are the two ends.
- AC-5 "any step": the mark is the last write, so a failure after it undoes every write there is.
- The refused save of answers of a finalized week is covered: `test/reflections-week-answers.e2e-spec.ts`,
  "refuses a finalized week with answers and keeps them (AC-5, E9)".

## Feedback addressed

Round of 2026-12-26T11:07:59Z, `spec-review.md` version 1.

| Finding | Change |
| --- | --- |
| F1 | Tests, "AC-4: no reopen": the search for a word is replaced by the exact set of writing operations. Left out are only the five resources that are not addressed by a week, so that a new endpoint there does not fail the row |
| F2 | Tests: new row "Request DTO: a body is not read (C2)" |
| F3 | AC-1 states that Goals, Progress Events, Contributions and plans stay as they were, and cites WR-AC-18, PRG-AC-33 and PRD §11; the row is unchanged |
| F4 (non-blocking) | No change: Side effects already names the departure from the checklist |
| F5 (non-blocking) | No change: option (a), two calls; US-08-09-api compares the confirmation between them |
| F6 (non-blocking) | No change: a note in ADR-014 is the owner's choice at acceptance |

## Open points

- Classes that extend `WeekRepository` and need the two new methods: `FakeWeekRepository` in
  `week-lock.spec.ts` and in `week-status.spec.ts`, `OpenWeeks` in `save-week-answers.spec.ts`,
  `CountingWeekRepository` in `test/support/week-use-case-fakes.ts`.
- `weekRowsOf` (`test/support/week-fixtures.ts`) gives `finalized` as a boolean only; the rows that
  assert the stored time need the time.
- `packages/api-client` (`openapi.json` and the generated types) is regenerated and committed
  (pattern 07).
- Until US-08-09-api a call finalizes whatever is stored at that moment, for good (C2). No web story
  calls the endpoint before that.
- At acceptance: the `week-finalization`, `weeks` and `reflections` rows of the module map, and the
  ADR-014 row of `api-patterns.md` §4 ("mark finalized").
