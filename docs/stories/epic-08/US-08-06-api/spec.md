---
artifact_type: specification
story: US-08-06-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-12-26T10:07:42Z
produced_by: spec-writer
inputs:
  - { path: docs/stories/epic-08/US-08-06-api/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-06-api/context.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-06-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-01-api/spec.md, version: 2 }
feedback:
  - { at: 2026-12-26T10:06:58Z, from: SPEC_REVIEW, key: changes_required }
risk: high
---

# US-08-06-api — Save and read the draft answers of a past week

## Summary

A signed-in user's three Reflection answers of a past week are kept on the server, one row per
Workspace and week with one `version`. One `PUT` saves all three, one `GET` reads them. It is the
first table and the first write of the module `reflections`.

Terms: **reviewable week** = a past week from the first week of use on (BR-028, `ReviewableWeek`).
**Answers row** = the stored answers of one Workspace and week.

## Acceptance criteria

- **AC-1** Given a pending reviewable week, when its three answers are saved with the current
  `version` (`0` when none are stored), then they are stored exactly as sent (well-formed Unicode
  text; Open points), blank ones as empty strings, and the answer is `200` with them and `version`
  raised by one. An unchanged save raises it too; a first save of three blank answers gives `version` 1. _(WR-AC-19, WR-AC-20, WR-AC-22, C1, C3, C4)_
- **AC-2** Given a reviewable week, when its answers are read, then the latest saved answers and their
  `version` are given, or three empty strings and `version` 0 when none are stored. After the
  finalization the read gives the same answers. _(WR-AC-23, WR-AC-34, D-08-14, D-08-15, R8)_
- **AC-3** Given a save whose `version` is not the stored one, a repeat of an applied save included,
  then it is refused with `409 stale_write` and the stored answers stay. Of two saves of one
  `version` at once, first saves included, exactly one is applied and the other is refused so.
  _(WR-AC-43, NFR-003, ADR-012, ADR-016 §1, R4)_
- **AC-4** Given an answer longer than 2,000 UTF-16 units as sent (CR + LF is two), or one with a
  control character other than tab, LF and CR, then the save is refused with `400 validation_failed`
  naming that answer, and nothing is stored. _(BR-031, WR-AC-21, ADR-004, C1, C2)_
- **AC-5** Given a finalized week, then the save is refused with `409 week_finalized`; given a week
  that is not reviewable, then the save and the read are refused with `400 validation_failed`. Nothing
  is stored, no week row included, and a save never slips past a finalization that runs at the same
  time. _(WR-AC-34, WR-AC-47, WR-AC-48, BR-028, BR-029, D60, D-08-12)_
- **AC-6** Given two Workspaces with answers for the same week, then each reads and changes only its
  own. _(NFR-002, ADR-011)_
- **AC-7** Given any outcome of a save or a read, `500` included, then no log line holds the text of an
  answer. _(NFR-004, ADR-007)_

## Out of scope

| What | Where it belongs |
| --- | --- |
| The prompts' texts (D07), the fields, the character counter, Saving… / Saved / Save Failed, Retry, the reload offer, no Discard Changes action, Finalize disabled while unsaved (WR-05, WR-06, WR-08, WR-15, FR-042, BR-031) | web stories of EPIC-08; this story gives them the `409` and the read |
| Dropping an invalid `?week=` from the URL (D60, WR-AC-47, web half) | web stories of EPIC-08 |
| Finalizing a week and its idempotent repeat (BR-029, D08, §12, ADR-014 `week-finalization`) | US-08-08-api; here a test seeds the finalized week |
| What a confirmation covers and what invalidates it (D32, D-08-05) | US-08-09-api; the `version` of the answers read is there for it |
| Removal with the account (FR-046, D10 exception) | the account deletion story |
| The answers inside `GET /reflections/weeks/{week}` | none: D-08-14 |
| A time of the last save; trimming, converting or comparing answers | none: R9, C1, C2, C4 |

## Design — api

### Endpoints

| Method and path | `operationId` | Auth | Success |
| --- | --- | --- | --- |
| `GET /api/v1/reflections/weeks/{week}/answers` | `getWeekAnswers` | `SessionGuard` | `200`, `Cache-Control: no-store` as the other reads of `reflections` |
| `PUT /api/v1/reflections/weeks/{week}/answers` | `saveWeekAnswers` | `SessionGuard` | `200`, for the first save too |

OpenAPI: tag `reflections`; both document `200`, `400` and `401`, the `PUT` also `409`.

### Request DTO

Path: the existing `WeekReviewParamsDto` (`week`: `calendar_date`, `monday`), for both endpoints.

| Body field | Type | Rules |
| --- | --- | --- |
| `wentWell` | string, required | the answer rules below; "What went well?" |
| `didNotGoAsPlanned` | string, required | the same; "What didn't go as planned?" |
| `willChangeNextWeek` | string, required | the same; "What will I change next week?" |
| `version` | integer, required | `@IsInt @Min(0) @Max(2147483647)`; `0` = no answers stored yet |

Answer rules: `@IsString`, `@NoControlCharactersExceptTabAndLineBreaks`,
`@MaxUtf16Length(MAX_ANSWER_LENGTH)`, OpenAPI `maxLength: 2000`. No `@Transform`: no trim, no
line-break or Unicode conversion. `""` and spaces only are valid; `null` and a missing answer are not.

### Response DTO

One class for both endpoints: `wentWell`, `didNotGoAsPlanned`, `willChangeNextWeek` (strings, never
`null`) and `version` (integer ≥ 0). The `200` of the save gives the row as stored, from `RETURNING`.

### Errors

Body per ADR-008. There is no `403` or `404` (R5).

| ID | Status, code | When | `fieldErrors` |
| --- | --- | --- | --- |
| E1 | `400 validation_failed` | an answer over 2,000 units | that answer: `["max_length"]` |
| E2 | `400 validation_failed` | an answer with a refused control character | that answer: `["control_characters"]` |
| E3 | `400 validation_failed` | an answer is missing, `null` or not a string | that answer contains `is_string` (other codes stand beside it: `stopAtFirstError` is `false`) |
| E4 | `400 validation_failed` | `version` is `-1` / `2147483648` | `version: ["min"]` / `["max"]` |
| E5 | `400 validation_failed` | `version` is missing, a fraction or a string | `version` contains `is_int` |
| E6 | `400 validation_failed` | an unknown body key, e.g. `workspaceId` | that key: `["whitelist_validation"]` |
| E7 | `400 validation_failed` | `week` is not a date / not a Monday | `week: ["calendar_date"]` / `["monday"]` |
| E8 | `400 validation_failed` | `week` is the current week, a later one or one before the first week of use | `week: ["week_not_reviewable"]` |
| E9 | `409 week_finalized` | save only: the week is finalized | none |
| E10 | `409 stale_write` | save only: `version` is not the stored one; `0` with answers stored; ≥ 1 with none stored | none |
| E11 | `401 session_invalid` / `session_expired` | the guard refuses | none |
| E12 | `500 internal_error` | the Workspace has no timezone entry, an invariant breach | none |

Precedence of a save: E11, then the DTO refusals (E1–E7), then E8, E9, E10 (R2). An invalid path and
an invalid body in one request both answer `400 validation_failed`; which is named is not fixed.

### Authorization

| Question | Answer |
| --- | --- |
| Who | any signed-in user, for their own Workspace |
| Workspace | `CallerWorkspace.of(principal.userId, tx)` inside the Unit of Work (pattern 08); none is accepted from the request |
| Another Workspace | not addressable: a week is a date, and every statement filters by the resolved `workspaceId` |

### Domain rules

| Rule | Owner |
| --- | --- |
| At most 2,000 UTF-16 units per answer (BR-031) | `reflections/domain`: `MAX_ANSWER_LENGTH` and a pure check the save runs before its transaction, as `ConfirmFirstPlan` runs `planLimitsRefusalOf`. The DTO uses the same constant and refuses first, so over HTTP the check never fails; a caller without the DTO gets a thrown domain error, which no endpoint maps |
| Which weeks are reviewable (BR-028, D-08-12) | `ReviewableWeek`, unchanged |
| A finalized week is read-only (BR-029, D-08-15) | `WeekLock.assertOpen` of `weeks`; the answers row holds no state of the week |
| A stale save is refused (ADR-012) | `reflections/domain`: its own stale-write error; the one of `focus` is not imported |

### Use cases

| Use case (`reflections/application`) | One `UnitOfWork.run`, in this order |
| --- | --- |
| Save | Workspace; `ReviewableWeek.of`; `WeekLock.assertOpen(workspaceId, [week], tx)`; one write. `version: 0` inserts, any other value updates; no row back is the stale-write error |
| Read | Workspace; `ReviewableWeek.of`; one unlocked select; no row gives three empty strings and `version` 0. No week row is created |

- `ReviewableWeek` runs before `assertOpen`, which creates a missing week row; a later refusal rolls
  that row back with the transaction.
- Once the week row exists, the week lock is shared and does not order two saves (R3): the unique key
  decides two inserts, the conditional update two later saves. Creating a missing week row makes the
  second save wait for the first; the unique key still refuses it. A finalization waits for a running save, and a save that
  waited for a finalization sees it (ADR-014).
- No re-read after a stale write: `assertOpen` has already ruled out the one blocking state.
- One endpoint with `version` ≥ 0 departs from the letter of pattern 01 (first create exactly `0`,
  edit ≥ 1), as C3 decides; both statements and their `409` are the pattern's.
- `ReflectionsController` maps `WeekNotReviewableError`, `WeekFinalizedError` and the stale-write
  error in one function, which `getWeekReview` uses instead of its inline mapping.
- `ReflectionsModule` gains the repository port and its Prisma adapter; it still exports nothing and
  gains no module dependency.

### Persistence

New table `app.reflection_answers`, Prisma model `ReflectionAnswers`, owned by `reflections`. The name
says answers, not draft: the row stays after the finalization (D-08-15).

| Column | Type |
| --- | --- |
| `id` | `uuid`, primary key, default `uuidv7()` (ADR-005) |
| `workspace_id` | `uuid NOT NULL`, FK `app.workspaces`, `ON DELETE RESTRICT` |
| `week_start` | `date NOT NULL` |
| `went_well`, `did_not_go_as_planned`, `will_change_next_week` | `text NOT NULL`, no default |
| `version` | `integer NOT NULL DEFAULT 1` |

| Topic | Fact |
| --- | --- |
| Constraints | unique `(workspace_id, week_start)`; CHECK `week_start` is a Monday; CHECK `version >= 1`. No length CHECK: `char_length` counts code points, not UTF-16 units |
| Trigger | `reflection_answers_bump_workspace_revision`, deferred, in the same migration (D-05-20, pattern 06) |
| First save | `INSERT … ON CONFLICT (workspace_id, week_start) DO NOTHING RETURNING` the answers and `version` |
| Later save | `UPDATE … SET` the answers, `version = version + 1 WHERE workspace_id, week_start` and `version` match, `RETURNING` the same |
| SQL | raw and parameterized for all three statements: `week_start` is a calendar date (pattern 06) |
| Index | the unique key serves the read and the update |
| Migration | additive, no backfill; CHECKs and trigger hand-written under a header comment, as in `20261215150647_add_weekly_plans` |
| No timestamps | no rule reads one and no source asks for one (R9) |

**Local command** (D-08-09, R7): `scripts/move-test-account-back.ts` moves `week_start` of the table,
one row at a time, oldest first, with the rows read after its second lock of the week rows. The
printed counts stay as they are; week rows are moved without a count too.

### Side effects

No outbox event and no log call. Each accepted save raises the Workspace revision through the trigger.

### Shared vectors

`reflectionAnswerVectors` in `packages/shared/src/validation-vectors/reflection-answer.ts`, exported
from its `index.ts`; rule BR-031 with C1 and C2; type `NormalizedVectorSet`, `stored` always equal to
`value`.

| | Values |
| --- | --- |
| Accept | `""`; spaces only; text with spaces and a line break at both ends; inner tab; LF; CR + LF; a decomposed letter (no NFC); Cyrillic; 2,000 units; 1,000 emoji; 1,999 units + LF; 1,998 units + CR + LF |
| Reject | 2,001 units; 2,001 spaces; 1,000 emoji + one unit; 2,000 units + LF; 1,999 units + CR + LF; NUL; DEL; NEL |

## Tests

| Case | Level | The test asserts |
| --- | --- | --- |
| AC-1: first and later save | e2e | `version: 0` answers `200` with `version` 1, then `version: 1` with other answers `200` with 2; each body is the answers sent, and a `GET` after each gives the same body |
| AC-1: exactly as sent | e2e | spaces at both ends, a final line break, CR + LF, a tab and an emoji, in three different answers, come back unchanged from the save and the read, each in its own field |
| AC-1: blank and unchanged | e2e | three empty answers with `version: 0` give `version` 1; the same body with `version: 1` gives 2 |
| AC-2: nothing stored | e2e | `200` with three empty strings and `version` 0; no week row and no answers row exist afterwards |
| AC-2: finalized week | e2e | the week is finalized after a save: the read gives the same answers and `version` |
| AC-3: E10, one after the other | e2e | `0` with answers stored, a lower, a higher, and ≥ 1 with none stored: `409` with only `code`; the stored row is unchanged or absent, and no new week row stays |
| AC-3: repeat | e2e | the same applied body sent again is `409 stale_write`; `version` is raised once |
| AC-3: two first saves at once, the week row already there | integration | both reach the insert of the answers; one resolves with `version` 1, the other is the stale-write error; one row with the winner's answers |
| AC-3: two first saves at once, no week row yet | integration | the second save waits while the first, its week row created, is not committed; then the first resolves with `version` 1 and the second is the stale-write error; one week row and one answers row, with the first one's answers |
| AC-3: two saves of one `version` at once | integration | the second waits for the row, then is the stale-write error; the row has the first one's answers and `version` 2 |
| AC-4: `reflectionAnswerVectors` | unit (request DTO) | for each answer field, every accept value passes and equals `stored`; every reject value fails with E1 or E2 |
| AC-4: domain limit | unit (use case) | 2,000 units pass; 2,001 in any one of the answers throws the domain error before the transaction starts |
| E3, E4, E5, E6 | unit (request DTO) | each is refused with its Errors row; `version` 0 and 2147483647 pass |
| AC-4: wiring | e2e | 2,001 units in one answer and a NUL in another give `400` with exactly these two `fieldErrors`; the stored row is unchanged |
| AC-5: E9 | e2e | a finalized week with answers: `409 week_finalized`, the row unchanged; one without answers: the same, no answers row |
| AC-5: E7, E8 | e2e | for `GET` and `PUT`: a value that is no date, a Tuesday, the current week, a future week and a week before the first one give `400` with their Errors row; no answers row and no week row is created |
| AC-5: against a finalization | integration | a save that holds the week lock makes the finalization wait, and both commit; a save that waits for a finalization is `WeekFinalizedError` and stores nothing |
| Precedence | e2e | an answer over the limit on the current week names the answer (E1 before E8); a finalized week before the first one gives E8, not E9; a finalized week with a stale `version` gives E9, not E10 |
| AC-6 | e2e | two users save different answers for the same Monday, both with `version: 0`, and one saves again: each reads only its own answers and `version` |
| AC-7: `200` and refusals | e2e | captured output over a `200` save and read, E1, E2, E9 and E10: the marker text of the answers is nowhere |
| AC-7: `500` at the write | e2e | the write method of the real answers adapter is made to reject with an error whose message holds the marker sent in the answers: the `PUT` answers `500` with only `internal_error`, the captured output has the line `request failed`, and the marker is nowhere in it |
| E11, and its precedence over E1–E7 | e2e | no token and a garbage token give `401 session_invalid` on both endpoints, each request also breaking a DTO rule: a Tuesday as `week` on the `GET`, an answer over the limit on the `PUT`; `session_expired` is the guard's own case, covered by `test/session-guard.e2e-spec.ts`, "lets a JWT through 1 ms before the absolute deadline and answers 401 session_expired at it (AC-3, C4)" |
| E12 | e2e | a Workspace without a timezone entry gives `500 internal_error` on both endpoints |
| Persistence: constraints | integration | a direct insert of a Tuesday, of `version` 0 and of a second row for the week is refused by the database |
| Persistence: revision trigger | integration, existing | `workspace-revision-triggers.int-spec.ts`, "gives every table with workspace_id exactly one deferred row-level revision trigger, the eight tables among them (AC-2)", fails for the new table without it |
| Local command: table listed | integration, existing | `move-test-account-back.command.int-spec.ts`, "are all either moved or listed as having no week (AC-7)" |
| Local command: rows moved | integration | "moves every listed column N weeks earlier and leaves every other one (AC-1)" in `move-test-account-back.int-spec.ts`, with an answers row in the account: `week_start` goes back with the week, every other column stays; an account with answers in two neighbouring weeks moves by one week without a unique violation |
| Contract | e2e (`test/openapi.e2e-spec.ts`) | both operations with their statuses; three required strings with `maxLength` 2000 and `version` 0–2147483647 in the body; four required response fields; `no-store` on the `GET` |
| Response header | e2e | the `200` of the `GET` has `Cache-Control: no-store` |

## Feedback addressed

Round of 2026-12-26T10:06:58Z, `spec-review.md` version 1.

| Finding | Change |
| --- | --- |
| F1 | Tests: the AC-7 row is split; the new row "AC-7: `500` at the write" injects a write failure whose message holds the marker. E12 keeps its own row |
| F2 | Tests: the requests of the E11 row also break a DTO rule |
| F3 | Tests: new row "AC-3: two first saves at once, no week row yet" |
| F4 (non-blocking) | No change: option (a), as Open points already says; the owner may still choose (b) |
| F5 (non-blocking) | No change: the control-character rule stays in the DTO, as for the Project, Goal and Contribution texts |

## Open points

- An unpaired UTF-16 surrogate (half an emoji, not valid text) cannot be stored as sent: `pg` writes
  it as U+FFFD (checked against the local database). No decision covers it, so no rule is added; the
  save's `200` shows what was stored. The vectors leave it out.
- Test support a new table needs: `cleanIdentity()` deletes its rows before the Workspace;
  `addWeekData` adds one; the hand-written `MOVED` map of `move-test-account-back.int-spec.ts` lists it.
- `packages/api-client` (`openapi.json` and the generated types) is regenerated and committed
  (pattern 07). A test that imports the vectors needs `@archipelago/shared` built first (pattern 03).
- At acceptance: pattern 01 gets the one-endpoint form (`version` ≥ 0, C3), if the owner wants it for
  other modules; the `reflections` row of the module map no longer says "no table yet".
