---
artifact_type: specification
story: US-04-21-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-08T19:50:00Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-04/US-04-21-api/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-21-api/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-21-api/clarification.md, version: 1 }
---

# US-04-21-api — Refuse a new Goal Deadline before today

## Summary

Create Goal and Update Goal refuse a Deadline that is set or changed to a day before the
Workspace's today (the `weeks` today, the one Overdue uses). An unchanged past Deadline on Update
and a cleared Deadline stay accepted. The DTO format rule (D-03-16) is untouched; the check is a
use-case rule in `goals`, answered as `422 goal_deadline_before_today`.

## Acceptance criteria

- **AC-1** Given Create Goal with a `deadline` before today, when the request is otherwise valid,
  then no Goal is created and the answer is `422 goal_deadline_before_today` with
  `fieldErrors.deadline`. A `deadline` of today, a later day, `null` or absent creates the Goal as
  before. _(BR-008, GOAL-AC-06, D-04-18)_
- **AC-2** Given Create Goal with several faults, then the answer follows `404 project_not_found`
  / `403 forbidden` → `409 project_archived` → this refusal → insert (`409 goal_name_taken`): a
  past `deadline` under an archived Project answers `project_archived`; a past `deadline` with a
  taken name answers the Deadline refusal. _(C2, D-03-25)_
- **AC-3** Given Update Goal with a `deadline` different from the stored one of the Goal at the
  request's `version` and before today, then nothing is saved (no field, no `version` change) and
  the answer is the AC-1 error; a changed `deadline` of today or later is saved with the other
  fields. A stored `null` makes any past `deadline` a change; past A → past B is a change.
  _(BR-008, GOAL-AC-06, GOAL-AC-20, D-04-18)_
- **AC-4** Given Update Goal with several faults, then the answer follows `409 project_archived`
  → `409 goal_archived` → `409 stale_write` (stored `version` ≠ request's) → this refusal → write
  (`409 goal_name_taken`). A stale `version` answers `stale_write` whatever the `deadline`.
  _(C1, D-03-25, ADR-012)_
- **AC-5** Given Update Goal whose stored Deadline is now before today, when the request carries
  the same date, then the Goal is saved with it and the other changes. A `null` or absent
  `deadline` (absent is `null`, the delivered contract) clears it and is always accepted, also
  when the stored Deadline is past. _(BR-008, GOAL-AC-06, D-04-18)_
- **AC-6** Given a Workspace whose timezone changes the day, then "today" is `WeekCalendar.today`
  of the caller's Workspace read in the use case's transaction; a boundary test around a non-UTC
  day change proves the day before today refused and today accepted, on Create and Update. A
  Workspace without a timezone entry stays `500 internal_error`. _(BR-018, ADR-014, ADR-017,
  D-04-14, D-04-17, D-04-18)_
- **AC-7** Given the refusal, then `goal_deadline_before_today` is documented in OpenAPI for
  Create and Update and present in the regenerated client; a malformed `deadline` stays
  `400 validation_failed` on `deadline` (D-03-16). _(ADR-008, NFR-002, GOAL-AC-11)_

## Out of scope

- The web form, DatePicker first day and error display: US-04-21-web (D-04-18). No Zod mirror and
  no new vector set (ADR-004); `deadlineVectors` values are unchanged, only its wording changes.
- Overdue (FR-021, `isOverdue`) and the Deadline format rule (D-03-16, `IsCalendarDate`).
- BR-013 "today" for Contributions; the quote is context only (D-04-14 wording).
- Authorization (NFR-002, GOAL-AC-39, FR-016): unchanged; the existing 404/403 mapping and
  Workspace checks of both use cases are kept, and the refusal is evaluated only after them.

## Design — api

### Endpoints

No new endpoint, no path or DTO change. `POST /api/v1/goals` (Create) and
`PATCH /api/v1/goals/:id` (Update, as delivered; verify the verb in the controller) gain one
error response each; success statuses unchanged. Both require the session (pattern 08).

### Request DTO

Unchanged: `deadline` keeps `IsCalendarDate()` with no lower bound (format only). Do not add a
`class-validator` rule for the new refusal: it depends on the Workspace's today and the stored
value (R5).

### Response DTO

Unchanged.

### Errors

| Status | Code                         | When                                                            | Body                                                                   |
| ------ | ---------------------------- | --------------------------------------------------------------- | ---------------------------------------------------------------------- |
| 422    | `goal_deadline_before_today` | Deadline set (Create) or changed (Update) to a day before today | `ApiError` with `fieldErrors.deadline: ['goal_deadline_before_today']` |

Choice (ADR-008): `422` is "a business rule refusing a valid request"; the request is well
formed, so `400 validation_failed` stays for format errors only (AC-7). `fieldErrors.deadline`
follows the `goal_name_taken` precedent so a client can name the field. Existing codes and their
order: AC-2, AC-4. Controller `create` and `update` map `GoalDeadlineBeforeTodayError` →
`ApiErrorException(422, 'goal_deadline_before_today', { deadline: ['goal_deadline_before_today'] })`
and add the code to the `@ApiUnprocessableEntityResponse({ type: ApiErrorBody, description })`
of each operation (neither has a 422 response today).

### Authorization

Unchanged (Workspace scoping ADR-011: Create resolves the Project through `lockForNewChild`,
Update loads the Goal and runs `assertWorkspaceResource`). The new check runs only after those, so
an outsider gets `404`/`403` as before and never learns anything about the Deadline.

### Domain rules (module `goals`)

- `domain/errors.ts`: `export class GoalDeadlineBeforeTodayError extends Error {}`.
- `domain/goal-deadline.ts` (beside `overdue.ts`), pure, both values `YYYY-MM-DD` (ADR-006):
  `isDeadlineRefused(input: { deadline: string | null; stored: string | null }, today: string): boolean`
  is true when `deadline !== null && deadline !== stored && deadline < today`. Create passes
  `stored: null`. Today itself is accepted.
- `CreateGoal` gains a `WeekCalendar` dependency. After `GoalProjectArchivedError` and before
  `goals.create`: `today = weekCalendar.today(workspaceId, tx)` (only when `deadline !== null`),
  throw `GoalDeadlineBeforeTodayError` when refused.
- `UpdateGoal` gains a `WeekCalendar` dependency. After the archived checks, before
  `goals.update`: if `found.goal.version !== command.version` throw `GoalStaleWriteError`
  (stale first, C1); then read today (only when `deadline !== null && deadline !== stored`) and
  throw `GoalDeadlineBeforeTodayError` when refused, with `stored = found.goal.deadline`. The
  `findById` row is the one the use case already read in this transaction; the conditional
  `UPDATE … WHERE version` stays the guard against a concurrent change (ADR-012) and still maps a
  zero-row write to `goal_archived` / `stale_write`.
- No rule is added to the `weeks` module; `goals` does no timezone arithmetic (ADR-017).
- `GoalsModule`: add `WeekCalendar` to the `provide(CreateGoal, …)` and `provide(UpdateGoal, …)`
  dependency lists (`WeeksModule` is already imported).
- Doc comments of both use cases name BR-008 / D-04-18 and the order.

### Persistence

None: no migration, no schema change; the refusal precedes any write in the same Unit of Work
(pattern 01), so nothing is saved and `version` stays.

### Side effects

None (no outbox event, no email).

### Shared vectors

None. Reword `packages/shared/src/validation-vectors/deadline.ts`: its header comment ("past,
today and future are all valid") and the accept note ("a past date is allowed") describe format
only (a date's position relative to today is a use-case rule, D-04-18); case values unchanged, so
the set's hash in the web story is recomputed only if the hash covers comments (the plan checks).

### Tests to supersede or add (for plan and TEST_FIRST)

- `apps/api/test/goals-create.e2e-spec.ts` `it.each([... '1999-12-31', '0001-01-01', ...])` encodes
  the superseded rule (clock `2026-01-01`): move the two past dates to a refusal case, keep
  `9999-12-31` and `2028-02-29`; add the boundary and the C2 order cases.
- `create-goal.spec.ts` and `update-goal.spec.ts` gain a `WeekCalendar` fake; their deadlines
  (`2026-06-15`, `2026-07-01`) need a today before them.
- Boundary unit specs reuse the `get-goal.overdue.spec.ts` pattern (`FakeClock` + timezone
  history).
- Update e2e: C1 order (stale + past), AC-5 (stored past, same date; stored past, `null`/absent).
- Controller mapping spec and `test/openapi.e2e-spec.ts` after `openapi:generate`
  (`packages/api-client` regenerated, not hand-edited).

## Open points

- The Update verb/path is taken from the delivered controller; nothing in this spec changes it.
- Reading today only when the Deadline is set and changed keeps Goals without it independent of
  the Workspace timezone entry; if the plan prefers one unconditional read, AC-6's `500` then also
  applies to those requests (not decided by any rule; keep conditional).
- Whether the `deadlineVectors` hash in `tests.md`/web covers its comments is a plan check.
