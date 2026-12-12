---
artifact_type: specification
story: US-05-02-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-12-12T11:57:47Z
produced_by: spec-writer
risk: high
inputs:
  - { path: docs/stories/epic-05/US-05-02-api/story.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-02-api/context.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-02-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-01-api/spec.md, version: 2 }
feedback:
  - { at: 2026-12-12T11:57:16Z, from: SPEC_REVIEW, key: changes_required }
---

# US-05-02-api — Update a Goal's progress

## Summary

`PATCH /api/v1/goals/:id/progress` sets a new absolute percentage on a Goal of the caller's
Workspace, with an optional Note and the `version` the client read. One transaction locks the week
of the server timestamp, then the Goal's Project, then writes the Goal on `id` + `version` and
appends one immutable Progress Event to the new table `app.goal_progress_events`. The story also
writes the shared vector set `progressVectors` (ADR-004) for US-05-06-web.

## Acceptance criteria

- **AC-1** Given a Goal of my Workspace, its current `version` and a whole percentage 0–100 that
  differs from its progress (higher or lower; from or to 100), when I send it with or without a
  Note, then the answer is `200` with `GoalDetailsResponseDto`: the new `progress`, `version` + 1,
  `status` unchanged (100 never completes it). Exactly one Event row exists for the change with
  `previous_progress` = the persisted value before the write, `new_progress`, the stored Note (or
  `NULL`) and `occurred_at` = the `Clock`'s instant. The Event is not in the answer. _(story AC-1;
  PRG-AC-06, 12, 13, 14, 21, 22, 35; FR-026; BR-016, BR-017; epic §8; C4)_
- **AC-2** Given a body whose `progress` is not an integer 0–100 (incl. a JSON string, `null`,
  absent), a `note` that fails D-05-05 (over 500 UTF-16 units after trim, a `\p{Cc}` other than
  tab/LF/CR, not a string), a missing or invalid `version` (not an integer 1–2147483647), or any
  other field (a timestamp included), then the answer is `400 validation_failed` with
  `fieldErrors` and nothing is written. A Note is trimmed at the ends; empty or blank after trim is
  stored as `NULL`. The accept/reject cases are `progressVectors`, iterated by the DTO test.
  _(story AC-2; PRG-AC-02, 05, 15; D-05-05; ADR-004, ADR-008; R4, R5)_
- **AC-3** Given the current `version` and the percentage the Goal already has, then the answer is
  `422 goal_progress_unchanged` with `fieldErrors.progress: ['goal_progress_unchanged']`; the Goal
  and its Events are unchanged and no `app.weeks` row is created. The table refuses an Event with
  `new_progress = previous_progress` (CHECK). A later save of another value appends a second Event
  and leaves the first one unchanged. _(story AC-3; PRG-AC-08, 17; BR-016, BR-017; C2, C5)_
- **AC-4** Given a `version` that is not the Goal's current one — with the same or another
  percentage, or because a concurrent save with the same `version` committed first — then the
  answer is `409 stale_write` with no `fieldErrors` and no copy of the state; the losing request
  changes neither the Goal nor any Event. A stale `version` wins over an unchanged value, so a
  repeat of a successful save is always `409`. _(story AC-3, AC-4; PRG-AC-36, 40; ADR-012,
  ADR-016 §1; NFR-003; C2)_
- **AC-5** Given a Goal ID that does not exist, or a Goal of another Workspace, then the answer is
  `404 goal_not_found` or `403 forbidden` (ADR-011), and nothing is written: no Goal change, no
  Event, no `app.weeks` row. _(story AC-5; PRG-AC-39; NFR-002; ADR-011; C1)_
- **AC-6** Given a failure of the Event insert after the Goal row was written, then the original
  error is rethrown, the Goal row deep-equals its snapshot and no Event exists. _(story AC-5;
  PRG-AC-35, 40; PF-10 step 4; patterns 01, 03)_
- **AC-7** Given a successful save, then before the Goal write the transaction has taken, in this
  order, the `weeks` lock on the `weekStart` that `weeksOfInstants` returns for the Event's
  timestamp (D-05-07; the `app.weeks` row then exists) and the Project lock (`lockOfChild`); no
  week comes from the client. _(story Notes; D-05-01 item 2; ADR-014 lock order; §2.3 rule 1;
  epic §8 recommendations)_

## Out of scope

- Refusals for a Completed or Archived Goal, an archived Project and a finalized week, their order
  and the archive race (BR-010, §2.3 rule 4, C14, D-05-01 item 3): US-05-03-api. Until then (C3)
  such a Goal with a current `version` is updated, `lockOfChild`'s `archived` is ignored, and a
  `WeekFinalizedError` from `assertOpen` is an unmapped `500`.
- Reading the history (US-05-04-api, US-05-05-api); the dialog, slider and "Reload Current
  Progress" of FR-026 and §3.3 (US-05-06-web, which re-reads after `409`, ADR-012 Refusal).
- A `requestId`: a repeat is safe through `version` (ADR-016 §1 and Consequences, NFR-003 D30).
- Storing the week or timezone on the Event (R7, D-05-02); timezone arithmetic in `goals`
  (ADR-017: `weeks` answers). D-05-08: no history entry is written here.
- A higher isolation level (epic §10 item 6): `READ COMMITTED` plus the locks and the conditional
  write (pattern 01).
- A database rule against UPDATE/DELETE of Events: immutability (BR-017, PRG-AC-17) is that the
  port has no update or delete method.
- A DB length CHECK on `note`: PostgreSQL counts code points, the bound is UTF-16 units
  (pattern 07); the DTO is the authority.

## Design — api

### Endpoint

- `PATCH /api/v1/goals/:id/progress`, `@UseGuards(SessionGuard)`, `@ApiBearerAuth()`, `200`,
  operationId `updateGoalProgress`, param `GoalIdParamDto` (existing).
- Why `PATCH` (epic §10 item 1): the request has a payload and `version`, like `PATCH /goals/:id`;
  pattern 01's `POST /:id/<verb>` is for payload-free transitions without `version`.
- Swagger: `ApiOkResponse(GoalDetailsResponseDto)`; `400`, `401`, `403`, `404`, `409`
  (`stale_write`), `422` (`goal_progress_unchanged`) with `ApiErrorBody`, as the existing routes.
- `openapi:generate` rewrites `packages/api-client/openapi.json` and `src/generated`; both are
  committed; `test/openapi.e2e-spec.ts` passes (pattern 07).

### Request DTO `UpdateGoalProgressRequestDto` (`presentation/update-goal-progress.request.dto.ts`)

- `progress`: integer, Swagger min 0 / max 100; `@IsInt() @Min(0) @Max(100)`. No conversion
  (`enableImplicitConversion: false`): `"50"`, `null`, absent fail `is_int`.
- `note?`: string, nullable, `maxLength: 500`; the decorators of `CreateContributionRequestDto.note`:
  `@Transform(trimToNull) @IsOptional() @IsString() @NoControlCharactersExceptTabAndLineBreaks()
@MaxUtf16Length(500)` (D-05-05, codes `control_characters`, `max_length`).
- `version`: integer, min 1 / max 2147483647; `@IsInt() @Min(1) @Max(2147483647)` (pattern 01).
- No other field: the global pipe's `forbidNonWhitelisted` answers `whitelist_validation` (R4).

### Response

`GoalDetailsResponseDto` (existing; has `progress`, `version`), built as `UpdateGoal` does: the
written `GoalView` plus `ProjectReferences.summaryOf`. No Event, no Prisma type (C4).

### Errors (ADR-008, mapped in `goals.controller.ts`)

| When                                     | Domain error                     | HTTP                                    |
| ---------------------------------------- | -------------------------------- | --------------------------------------- |
| DTO fails                                | —                                | `400 validation_failed` + `fieldErrors` |
| No / bad session                         | —                                | `401` (guard, pattern 08)               |
| Goal of another Workspace                | `WorkspaceAccessDeniedError`     | `403 forbidden`                         |
| No Goal                                  | `WorkspaceResourceNotFoundError` | `404 goal_not_found`                    |
| Loaded `version` ≠ request; write 0 rows | `GoalStaleWriteError` (existing) | `409 stale_write`, no `fieldErrors`     |
| Same value, current `version`            | new `GoalProgressUnchangedError` | `422 goal_progress_unchanged` (\*)      |
| No timezone entry; `WeekFinalizedError`  | —                                | `500 internal_error` until US-05-03-api |

(\*) with `fieldErrors.progress: ['goal_progress_unchanged']`, as `goal_deadline_before_today`.

### Authorization

The Workspace comes from `CallerWorkspace.of(principal.userId, tx)`; the Goal is loaded by ID with
`findById` (unlocked, no filter) and checked with `assertWorkspaceResource({ resourceType: 'goal',
… })` before anything else in the transaction (pattern 08, ADR-011, C1).

### Use case `UpdateGoalProgress` (`goals/application/update-goal-progress.ts`)

`execute({ userId, goalId, progress, note: string | null, version }): Promise<GoalDetailsView>`,
in one `unitOfWork.run`:

1. `callerWorkspace.of` → `goals.findById` → `assertWorkspaceResource` (404/403).
2. `found.goal.version !== version` → `GoalStaleWriteError` (C2: before step 3).
3. `found.goal.progress === progress` → `GoalProgressUnchangedError` (BR-016).
4. `at = clock.now()` (ADR-006, PRG-AC-14).
5. `weekCalendar.weeksOfInstants(workspaceId, [at], tx)` → `[{ weekStart }]`, then
   `weekLock.assertOpen(workspaceId, [weekStart], tx)` (D-05-07, ADR-014).
6. `projectReferences.lockOfChild({ projectId, caller }, tx)`; result not checked here (C3).
7. `goals.setProgress({ id, version, progress }, tx)`; `null` → `GoalStaleWriteError` (no
   re-read: the guard is `id` + `version` only, C3).
8. `goals.appendProgressEvent({ workspaceId, goalId, previousProgress: found.goal.progress,
newProgress: progress, note, occurredAt: at }, tx)`.
9. `projectReferences.summaryOf` → `{ ...updated, project }`.

- `previousProgress` from the unlocked load is the persisted prior value: one `version` covers
  progress (ADR-012 Column) and step 7 matches only that `version` (R2, epic §8).
- Steps 1–3 run before any lock or write, so 403/404/409/422 leave no `app.weeks` row (C1).
- Lock order: week row → Project row → Goal row (step 7's UPDATE), as `ContributionGate`.
- Wiring (`goals.module.ts`): `provide(UpdateGoalProgress, [UnitOfWork, CallerWorkspace,
GoalRepository, ProjectReferences, WeekCalendar, WeekLock, Clock])`; `WeekLock` is exported by
  the already imported `WeeksModule`, `Clock` is already provided.

### Domain rules (module `goals`)

| Rule                            | Where                                                     | IDs                   |
| ------------------------------- | --------------------------------------------------------- | --------------------- |
| integer 0–100                   | DTO, `goals_progress_check` (exists), Event CHECKs        | BR-016, PRG-AC-02     |
| unchanged value refused         | step 3; Event CHECK `new <> previous`                     | BR-016, PRG-AC-08, C5 |
| one Event per change, one `tx`  | steps 7–8                                                 | BR-017, PRG-AC-12, 35 |
| server timestamp only           | `Clock`; no request field                                 | PRG-AC-14, 15         |
| append-only                     | no update/delete method for Events                        | BR-017, PRG-AC-17     |
| 100% does not complete the Goal | `setProgress` writes only progress, version, `updated_at` | BR-010, PRG-AC-21     |

### Port `GoalRepository` — two new methods (two, so AC-6 can fail only the insert, pattern 03)

- `setProgress(fields: { id: string; version: number; progress: number }, tx):
Promise<GoalView | null>` — raw `UPDATE app.goals SET progress = $p, updated_at = now(),
version = version + 1 WHERE id = $id AND version = $v RETURNING` the goal columns; 0 rows →
  `null`.
- `appendProgressEvent(event: { workspaceId; goalId; previousProgress; newProgress; note: string |
null; occurredAt: Date }, tx): Promise<void>` — one `INSERT INTO app.goal_progress_events`.

### Persistence (`app` schema, migration `add_goal_progress_events`)

Model `GoalProgressEvent` → `@@map("goal_progress_events")`, back-relation `progressEvents` on
`Goal` (schema only); pattern 06 naming.

| Column              | Definition                                                                                     |
| ------------------- | ---------------------------------------------------------------------------------------------- |
| `id`                | `uuid`, default `uuidv7()` (ADR-005)                                                           |
| `workspace_id`      | `uuid NOT NULL`, FK → `workspaces`, `RESTRICT` (ADR-011)                                       |
| `goal_id`           | `uuid NOT NULL`; FK `(goal_id, workspace_id)` → `goals(id, workspace_id)`, `RESTRICT`          |
| `previous_progress` | `smallint NOT NULL`, CHECK `BETWEEN 0 AND 100`                                                 |
| `new_progress`      | `smallint NOT NULL`, CHECK `BETWEEN 0 AND 100`; CHECK `new_progress <> previous_progress` (C5) |
| `note`              | `text NULL`                                                                                    |
| `occurred_at`       | `timestamptz(3) NOT NULL`, no default; from `Clock` (ADR-006)                                  |

- Index `@@index([goalId, occurredAt(sort: Desc), id(sort: Desc)])` (epic §8, R8).
- The three CHECKs are added by hand to the generated `migration.sql` (Prisma cannot express
  them), named `goal_progress_events_previous_progress_check`, `…_new_progress_check`,
  `…_changed_check`. New, empty table: no backfill.

### Side effects and logging

No outbox event or email. No new log call; the Note and the body are never logged (NFR-004,
ADR-007, R9).

### Shared vectors (ADR-004; written at TEST_FIRST)

`packages/shared/src/validation-vectors/progress.ts`, re-exported from its `index.ts`; the header
comment names BR-016, BR-017, PRG-AC-02, PRG-AC-05, D-05-05.
`export const progressVectors = { progress, note }`:

- `progress: NumberVectorSet` — accept `0`, `1`, `50`, `99`, `100`; reject `-1`, `101`, `0.5`,
  `99.5`.
- `note` = `contributionVectors.note` (the same object, so D-05-05's "equal entries" holds by
  construction; accept entries carry `stored`).
- `"50"`, `null`, an absent `progress`, and `null`/absent `note` are transport cases tested beside
  the DTO, not vectors (R5).

### Tests (pattern 03; all files new)

- **unit** `goals/presentation/update-goal-progress.request.dto.spec.ts` — AC-2: iterate
  `progressVectors.progress` and `.note` (assert `stored`), the transport cases, `version` 0 / 1 /
  2147483647 / 2147483648 / `"1"`, an extra field (`occurredAt`).
- **unit** `goals/application/update-goal-progress.spec.ts` (in-memory fakes) — AC-1 commands to
  the ports and `previousProgress` = loaded value; AC-3/4/5: stale before unchanged, and no
  `Clock`, `weeksOfInstants`, `assertOpen`, `lockOfChild` or write on 403/404/409/422; AC-7 call
  order; `setProgress` `null` → stale.
- **int** `goals/infrastructure/prisma-goal-repository.progress.int-spec.ts` — AC-1 rows written by
  both methods; AC-4 `setProgress` `null` on a stale `version`; AC-3 raw inserts with
  `new = previous`, `-1`, `101` refused by the named CHECKs; a second Event leaves the first
  unchanged.
- **int** `goals/application/update-goal-progress.int-spec.ts` — AC-6 rollback (real adapter, only
  `appendProgressEvent` rejecting: same error, Goal row deep-equal, no Event, `weekRowsOf`
  empty); AC-4 two concurrent saves with one `version` → one success, one
  `GoalStaleWriteError`, one Event; AC-7 the `app.weeks` row of the instant's week exists after
  success; AC-5 `weekRowsOf` empty after 404/403.
- **e2e** `test/goals-progress.e2e-spec.ts` (`createUserWithWorkspace`, `insertGoal` with
  `progress`, `FakeClock`; new fixture `progressEventsOf(goalId)` in
  `test/support/goal-fixtures.ts`, `[]` until the table exists) — AC-1, one test per case, each asserting the `200` body
  (`progress`, `version` + 1, `status`) and exactly one Event row (`previous_progress`,
  `new_progress`, `note`, `occurred_at` = the `FakeClock` instant): 40→60 without Note (`NULL`);
  60→40 (decrease); 99→100, `status` stays `active`; 100→30; Note `' x '` stored `'x'`; Note
  `'   '` stored `NULL`. AC-2–AC-5: `400` cases (Goal row unchanged, no Event); `401`; `403` for
  another Workspace's Goal (ADR-011 Tests); `404`; `409` stale and repeat; `422` body.

## Open points

- `GoalProgressUnchangedError` joins `goals/domain/errors.ts`; only this route maps it.
- A `progress` outside 0–100 reaches the DB CHECKs only if the DTO is bypassed; no mapping needed.
- US-05-03-api extends step 6 (refuse an archived Project), adds lifecycle guards to
  `setProgress` with a re-read on `null`, and maps `WeekFinalizedError`; the step order leaves
  those slots; it also places its refusals relative to step 2 (D-02-17: a blocking state's `409`
  wins over `stale_write`).
- US-05-04-api reads by the index above and computes each Event's week with `weeksOfInstants`.

## Feedback addressed

| Finding | Change |
| --- | --- |
| F1 | Tests → e2e names the six AC-1 cases, each asserting the body and the one Event row read back with `progressEventsOf` (new fixture). |
| F2 | Open points: US-05-03-api places its refusals relative to step 2 (D-02-17). |
| F3 | e2e `400` cases assert no write; the AC-6 int test asserts `weekRowsOf` empty. |
