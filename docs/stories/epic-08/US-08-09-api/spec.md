---
artifact_type: specification
story: US-08-09-api
layer: api
version: 3
status: APPROVED
updated_at: 2026-12-26T18:19:08Z
produced_by: spec-writer
inputs:
  - { path: docs/stories/epic-08/US-08-09-api/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-09-api/context.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-09-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-08-api/spec.md, version: 2 }
feedback:
  - { at: 2026-12-26T12:21:05Z, from: SPEC_REVIEW, key: changes_required }
  - { at: 2026-12-26T18:18:11Z, from: HUMAN_ACCEPTANCE, comment: "прибрати «Goal» з AC-1 та AC-3 у story.md; тоді SQL-кейс в AC-1 теж можна прибрати" }
risk: high
---

# US-08-09-api — Refuse to finalize a week that changed since its review

## Summary

Finalize now carries what the user confirmed: the version of the review and the version of the
answers. Under the exclusive week lock the server compares both with the week as it is now, and
refuses a difference with `409 week_review_changed`. The review read gains the version to confirm.

Terms: **confirmation** = `reviewVersion` + `answersVersion` of the Finalize body. **Current** = equal
to the review and the answers as they are under the lock. **The review** = the `200` body of
`GET /reflections/weeks/{week}` without `reviewVersion`. No web story calls Finalize before this
refusal exists (D-08-01).

## Acceptance criteria

- **AC-1** Given a pending reviewable week and a confirmation that is no longer current, when the week
  is finalized, then the answer is `409 week_review_changed`, the week stays pending and nothing is
  stored, a week row included. No longer current means that one of these changed since it was read:
  the date or duration of a Contribution; a progress value, the plan, or the set of Goals the
  review shows; the name or the completed or archived state of a Goal or Project it shows; or the
  answers were saved, also with the same text. _(WR-AC-29, WR-AC-31, WR-AC-32, WR-AC-33, WR-AC-44,
  WR-12, BR-029, D22, D24, D26, D32, §7.2, D-08-05, D-08-17)_
- **AC-2** Given that refusal, when the review and the answers are read again and the new versions are
  sent, then the week is finalized with `200`. The old confirmation is refused for as long as the week
  differs from it. _(WR-AC-45, WR-16, §7.3, D-08-17)_
- **AC-3** Given a Contribution is added, deleted, moved into or out of the week, or edited in its
  date within the week or its duration while Finalize runs, then exactly one of two outcomes holds: the
  change is stored and Finalize is refused as in AC-1, or the week is finalized and the change is
  refused with `WeekFinalizedError` (`409 week_finalized`) and not stored in either week.
  _(WR-AC-29, CON-AC-41, BR-015, D-04-10, D-08-06, ADR-014)_
- **AC-4** Given a progress update that began before the end of the week and changes a value the review
  shows, while Finalize runs just after that end, then the outcome is one of the same two. Finalizing
  itself changes no Progress Event, Goal, Contribution or plan. _(PRG-AC-33, WR-AC-18, PRD §11, BR-017,
  D-05-03, D-08-06)_
- **AC-5** Given a save of the answers while Finalize runs, then either the save is stored and Finalize
  is refused, or the week is finalized with exactly the confirmed answers and the save is refused.
  _(WR-AC-43, WR-AC-44, D31, D-08-15)_
- **AC-6** Given only changes that leave the review as it was read (a Contribution's note, changes that
  cancel out, a change undone, progress of a Goal the review does not show), when the week is
  finalized with that confirmation, then it is finalized. _(D-08-05, D-08-17)_
- **AC-7** Given any call without a well-formed confirmation, then it is `400 validation_failed`, also
  on a finalized week, and nothing is stored. A well-formed one on a finalized week is `200` with the
  first status and time, current or not, and writes nothing. _(C1, ADR-016 §4, D23, WR-AC-30, NFR-003)_

## Out of scope

| What | Where it belongs |
| --- | --- |
| The confirmation dialog and its locked data, success after commit, the conflict banner, Retry Finalization, reading the status after an unclear failure, no repeat by the web on its own (FR-043, §7.2, §7.3, ADR-016 §6, web halves of WR-12, WR-16) | US-08-09-web, US-08-10-web |
| The offer to reload the latest answers after a stale save (web half of WR-AC-43) | US-08-07-web; the refusal `stale_write` exists (US-08-06-api) |
| Keeping the compared names, states and figures (D-08-02) | US-08-10-api |
| The refusals of every module on a really finalized week, its Events and plan versions (WR-AC-39, WR-AC-40, §11, D10) | US-08-11-api; the writers are unchanged |
| Removal with the account (BR-029 exception) | the account deletion story |
| A list of what changed, a stored counter, a migration, a change in the writers of the week, an outbox event, a log line | none: clarification Q1, context R5, R12 |

## Design — api

### Endpoints

| Method and path | `operationId` | Auth | Change |
| --- | --- | --- | --- |
| `GET /api/v1/reflections/weeks/{week}` | `getWeekReview` | `SessionGuard` | the `200` body gains `reviewVersion`; still the one read of the review (D-08-11) |
| `GET /api/v1/reflections/weeks/{week}/answers` | `getWeekAnswers` | `SessionGuard` | none; its `version` is the `answersVersion` to send (D-08-14) |
| `POST /api/v1/reflections/weeks/{week}/finalize` | `finalizeWeek` | `SessionGuard` | required JSON body; new `409`; success stays `200` |

### Request DTO

`FinalizeWeekRequestDto`, in `src/workflows/week-finalization/` (pattern 01). Path: `WeekReviewParamsDto`,
unchanged.

| Field | Type | Rules (`fieldErrors` codes) |
| --- | --- | --- |
| `reviewVersion` | string, required | `@IsString` (`is_string`), `@Matches(/^[0-9a-f]{64}$/)` (`matches`); never trimmed or lower-cased |
| `answersVersion` | integer, required | `@IsInt` (`is_int`), `@Min(0)` (`min`), `@Max(2147483647)` (`max`), as `version` of `SaveWeekAnswersRequestDto`; `0` = no answers saved |

Both names are qualified because one body carries two versions. The review is no stored resource with
an ADR-012 `version`; ADR-012 Consequences leaves this confirmation to the epic.

### Response DTO

| DTO | Change |
| --- | --- |
| `WeekReviewResponseDto` | `reviewVersion: string`, required, `pattern` as above, described as opaque: compare or send it, never interpret it. Present for a finalized week too |
| `PastWeekResponseDto` (Finalize) | none |

### Errors

Body per ADR-008.

| ID | Status, code | When | `fieldErrors` |
| --- | --- | --- | --- |
| E1 | `401 session_invalid` / `session_expired` | the guard refuses | none |
| E2 | `400 validation_failed` | `week` is not a date / not a Monday | `week: ["calendar_date"]` / `["monday"]` |
| E3 | `400 validation_failed` | a field is missing, malformed or unknown, or there is no body | the field with its codes above; `whitelist_validation` for an unknown one |
| E4 | `400 validation_failed` | the body is not a JSON object | none |
| E5 | `400 validation_failed` | the week is not reviewable (BR-028, D-08-12) | `week: ["week_not_reviewable"]` |
| E6 | `409 week_review_changed` | the week is open and the confirmation is not current | none |
| E7 | `500 internal_error` | no timezone entry, or a step fails unexpectedly | none |

- Precedence: E1; E2, E3, E4; E5; a finalized week → `200`; E6.
- An invalid `week` together with an invalid body answers one of E2 to E4; which one is not part of the
  contract (the pipes of both parameters run in one `Promise.all`, `createPipesFn` of `@nestjs/core`).
- E6 is apart from `stale_write` (the conflict of a save, epic §10.1) and from `week_finalized` (a
  change of a finalized week). It does not say whether the review or the answers differ.

### Authorization

Unchanged (NFR-002, ADR-011): any signed-in user, for their own Workspace, resolved by
`CallerWorkspace.of` inside the Unit of Work. The comparison reads only that Workspace, so a
confirmation taken from another Workspace grants nothing: it is only a value that matches or not.

### Domain rules

| Rule | Owner |
| --- | --- |
| What a confirmation covers and when it is current (D-08-05, D-08-17) | `reflections` |
| The version of the review | `reflections`: SHA-256, lower-case hex, of the serialized review read |
| The finalized state, its lock and its time | `weeks`: `WeekFinalization`, unchanged |
| One transaction and the order of the steps (D21, §7.2) | `workflows/week-finalization` |

**The version of the review**

| Question | Answer |
| --- | --- |
| Derived from | the very `WeekReviewRead` that the call returns or compares, never a separate query (context R8, epic §12). A read that straddles a commit thus carries a version of its own figures and is refused later |
| Covers | the whole read: week, zone, status, attention of both plan versions with their numbers and Goal order, progress (BR-030), time by Goal and day, names and states of Goals and Projects. No hand-picked list, so a part added to the review later is covered |
| Leaves out | what the read does not hold: a Contribution's note, ID or `version`, single Contributions of one Goal and day, a Goal's priority, the answers (NFR-004) |
| Same data, same version | the read has a fixed order: equal minutes by Goal ID (`mostMinutesFirst`), Event-only Goals by ID (`activeGoalIdsOf`), days by date (`daysOf`), plan Goals by position (`findVersions`). `dayMinutes`, which has no order, is not part of `WeekReviewRead` |
| A later release changes the read | confirmations read before it are refused once; the user reviews again |

### Use case

`FinalizeWeek`, one `UnitOfWork.run`; its command gains the confirmation.

| Step | Contract | Result |
| --- | --- | --- |
| 1 Workspace | `CallerWorkspace.of` | as before |
| 2 Eligibility | `ReviewableWeek.of` | the `PastWeek`, or E5 |
| 3 Exclusive lock | `WeekFinalization.lock` | a stored time → answer it, nothing compared; `null` → step 4 |
| 4 Compare | new `WeekConfirmation.assertCurrent` | returns, or throws `WeekReviewChangedError` |
| 5 Mark | `WeekFinalization.mark` | the time written, read under the lock as before |

The error leaves `run`, so the week row that step 3 may have created is rolled back.

**Contracts and classes**

| Where | Change |
| --- | --- |
| `reflections/application` | the calculation of `GetWeekReview` moves into one service that both callers use: `WeekReview.of({ caller, week: PastWeek, finalizedAt: Date \| null }, tx): Promise<WeekReviewRead>`. `GetWeekReview` keeps its Unit of Work, the Workspace, `ReviewableWeek` and the status read before the minutes; `execute` now gives `WeekReviewRead & { reviewVersion: string }` |
| `reflections/application` | `reviewFingerprintOf(read: WeekReviewRead): string`, which gives the `reviewVersion`: a pure function that both `GetWeekReview` and `WeekConfirmation` call. It uses `createHash` of `node:crypto` directly: deterministic and without I/O, so no port. The version is never part of its own input |
| `reflections/application` | `WeekConfirmation.assertCurrent({ caller, week: PastWeek, confirmation: { reviewVersion, answersVersion } }, tx): Promise<void>`: compares the review of an open week (`finalizedAt: null`) and the stored answers' `version`, `0` without a row |
| `reflections/domain` | `WeekReviewChangedError`, code `week_review_changed`; carries neither version |
| `reflections/contracts`, `ReflectionsModule` | publish `WeekConfirmation` and `WeekReviewChangedError`. The answers repository and `GetWeekReview` stay private |
| Workflow controller | maps `WeekReviewChangedError` to E6 beside its E5 mapping; every other error is rethrown |

The workflow hands over the week of step 2 and compares only after `null` in step 3, so history and
status are not read a second time.

### Persistence

No migration, table, column or index. Step 4 only reads; `reflections` writes nothing (D-08-16).

| Question | Answer |
| --- | --- |
| Why after the lock | `READ COMMITTED`: only statements after `FOR UPDATE` see every committed change of the week, and no writer of the week can commit until the end (ADR-014, epic §12, context R6) |
| Names and states | their writers take no week lock. A change committed after step 4 read the Goal counts as made after the finalization (D-08-17) |
| Deadlock | none: Finalize locks one week row, then only reads; a cross-week edit locks its weeks in ascending order (context R10) |
| Two calls at once | the second waits; after a finalization it answers `200` whatever it confirmed |
| Work under the lock | a fixed number of statements, those of one review read plus the answers row, for one week |

### Side effects

- No outbox event and no log call. The versions and the answers reach no log; a `4xx` is not logged
  (pattern 07, NFR-004).
- A refusal writes no row, so the Workspace revision stays as it was.

### Shared vectors

None: both fields are machine values the web passes on; no form mirrors them.

## Tests

"Refused" = E6 with exactly `{ code: "week_review_changed" }`, no finalized week row, all other rows as
before the call. No test asserts a literal version.

| Case | Level | The test asserts |
| --- | --- | --- |
| AC-1: each shown change | e2e | one row each, made after the review and the answers were read: a Contribution added, deleted, its date within the week, its duration; a Progress Event of a shown Goal (seeded in the week); a plan version added (seeded); a Goal renamed, completed, archived; a Project renamed, archived. Each: refused |
| AC-1: a Goal enters the review | e2e | a week without a plan, a Goal without time in it: a Progress Event of that Goal (seeded in the week) after the read adds it to `progress` (BR-030): refused |
| AC-1: the answers | e2e | the first save after `answersVersion` 0, and a later save with the same text: each refused; the saved answers and their `version` are still read |
| AC-1: nothing stored | e2e | a week without a week row: refused; no week row exists, the Workspace revision is unchanged, the overview shows `pending` |
| AC-2 | e2e | after a refusal the old confirmation is refused again; the versions read anew give `200` and the finalized week |
| AC-6 | e2e | a new note; two Contributions of 30 minutes replaced by one of 60, same Goal and day; a duration changed and set back; a Progress Event of a Goal outside the plan of a planned week: each `200` with the first confirmation |
| AC-6: a bare week | e2e | no plan, time, Event or answers: the versions read, `answersVersion` 0 → `200` |
| AC-3: the change first | integration | create, delete, edit of the date within the week, edit of the duration, move in, move out, each held open after its write; the confirmation is read before the change commits. Finalize waits for a lock; released, the change is stored and Finalize rejects with `WeekReviewChangedError`; the week is open |
| AC-3: Finalize first | integration | Finalize held open after its mark: each of the same six changes waits, then rejects with `WeekFinalizedError`; the week is finalized and the Contributions of both weeks equal their snapshot |
| AC-4: the update first | integration | the update's clock is before the end of the week, Finalize's after it; the review is read after that end and before the update commits. The update held open after its write: Finalize waits, then rejects with `WeekReviewChangedError`; the Goal and the Event are stored |
| AC-4: Finalize first | integration | the same clocks, Finalize held open after its mark: the update waits, then rejects with `WeekFinalizedError`; the Goal and its Events equal their snapshot |
| AC-4: no Event changed | e2e, existing | `reflections-week-finalize.e2e-spec.ts`, "changes no Goal, Progress Event, Contribution, plan or answers row (AC-1)", with a current confirmation |
| AC-5: both orders | integration | the save held open first, the confirmation read before it commits: Finalize waits, then rejects with `WeekReviewChangedError`, the save is stored. Finalize held open first: the save waits, then rejects with `WeekFinalizedError`, the answers row equals the confirmed one |
| Two calls at once | integration, existing | `week-finalization.int-spec.ts`, "gives two calls at once the first time, with %s (AC-4)", each call with a well-formed confirmation, the first one's current |
| AC-7, E3 | e2e | no body; each field missing; `reviewVersion` of 63 and 65 characters, in upper case, and a number; `answersVersion` `-1`, `1.5`, `"0"` and 2147483648; an unknown field: each `400` that names the field; no week row |
| E4 | e2e | an array as body: `400` with only the code |
| AC-7: a finalized week | e2e | without a body: `400`, the week row unchanged; with a well-formed confirmation that is not current: `200` with the first time, week row and revision unchanged; the review read of that week has a `reviewVersion` |
| Precedence E3 before E5 | e2e | the current week with a malformed `reviewVersion`: `fieldErrors` names only `reviewVersion` |
| Precedence E5 before E6 | e2e | the current week with a well-formed confirmation: `week_not_reviewable` |
| Precedence E1 | e2e | no token and no body: `401 session_invalid` |
| `reviewVersion` | e2e | two reads of an unchanged week give the same value, of the form in Request DTO |
| Authorization | e2e | a change in another Workspace, in the same week, does not refuse the caller's confirmation |
| Contract | e2e (`test/openapi.e2e-spec.ts`) | `finalizeWeek`: required `requestBody` `FinalizeWeekRequestDto` with both fields required, exactly `200`, `400`, `401`, `409`, the last as `ApiError`; `WeekReviewResponseDto` requires `reviewVersion` |

Notes on the levels:

- The races run the real `FinalizeWeek` and the real use cases of the writers; the existing race specs
  of those writers finalize by SQL (D-04-10, D-05-03).
- An edit of a Contribution's Goal is no case: no use case makes one (`UpdateContributionRequestDto` has
  no `goalId`). A user changes the Goal by delete and create, both in the AC-1 and AC-3 rows.
- "The change first" also proves that the comparison runs after the lock: made before it, Finalize
  would succeed.
- Plan writes have no race of their own here: no AC names one, they take the same lock, and
  `confirm-first-plan.race.int-spec.ts` races one with a finalization by SQL. The plan as a shown
  change is a row of AC-1, seeded because no endpoint plans a past week (BR-020).
- E2 and E7 keep the cases of US-08-08-api, now sent with a well-formed confirmation.

## Feedback addressed

Round of 2026-12-26T18:18:11Z, the owner's comment at `HUMAN_ACCEPTANCE` (`review.md` version 1, For
the human, "Goal of a Contribution").

| Comment | Change |
| --- | --- |
| Remove "Goal" from AC-1 and AC-3 | AC-1 names the date or duration of a Contribution only; AC-3 loses its sentence on the Goal; the note on the levels is shortened. `story.md` is not an output of this stage and is unchanged: see Open points |
| The SQL case of AC-1 can go too | removed from the row "AC-1: each shown change"; every other case stays |

The design is unchanged: the version still covers the whole review read, time by Goal included.

## Open points

- `story.md` version 2 still names the Goal of a Contribution in AC-1 and AC-3, and `clarification.md`
  repeats it (Q1, Story changes). The owner's comment of 2026-12-26 removes it, so this spec follows the
  comment; the edit of `story.md` is still to be made by whoever owns that file.
- Existing tests that this contract makes wrong, beside those in `context.md` → Existing code: every
  call without a body in `test/reflections-week-finalize.e2e-spec.ts`, its `400` and `500` cases included;
  the whole-body `toEqual` with `PENDING_PAST` in `test/reflections-week-review.e2e-spec.ts`;
  `get-week-review.spec.ts`, which builds `GetWeekReview` directly.
- `packages/api-client` (`openapi.json` and the generated types) is regenerated and committed
  (pattern 07).
- Consequence of D-08-17 for AC-3 and AC-4: a concurrent change that the review does not show (a note,
  progress of a Goal outside the plan) and that commits first is stored, and the week is finalized
  after it. History stays intact: the change precedes the finalization.
- US-08-10-api must keep the very read that step 4 compared (D-08-17). `assertCurrent` returns nothing
  until that story needs it.
- At acceptance: the `week-finalization` and `reflections` rows of the module map.
