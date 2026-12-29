---
artifact_type: specification
story: US-08-11-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-12-26T21:14:12Z
produced_by: spec-writer
inputs:
  - { path: docs/stories/epic-08/US-08-11-api/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-11-api/context.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-11-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-10-api/spec.md, version: 2 }
feedback:
  - { at: 2026-12-26T21:13:23Z, from: SPEC_REVIEW, key: changes_required }
risk: normal
---

# US-08-11-api — Prove that a finalized week refuses every change

## Summary

One e2e file proves over HTTP that a week finalized through Finalize refuses every change of its
Contributions, plan and Reflection, keeps its Progress Events, and reads as finalized on the Dashboard.
Tests only: no production code, endpoint or rule changes (D-08-01).

Terms, all of one Workspace: **W** = a past week finalized through Finalize, the Previous Week, with a
plan of two versions, Contributions, Progress Events and saved answers. **W0** = an earlier past week
without a plan, also finalized through Finalize. **Account rows** = every row `accountRowsOf` returns
(`test/support/account-rows.ts`), the Workspace `revision` included. **The comparison Goal** = a Goal
with time in W that is in both plan versions.

## Acceptance criteria

- **AC-1** Given W, when a Contribution is added to it, edited inside it, deleted from it, moved out of
  it, or moved into it from the current week, or when a Contribution of W is edited or deleted after its
  Goal was archived and restored, then each is refused (E1) and the account rows are unchanged by it.
  _(WR-AC-39, BR-015, CON-AC-17..20, CON-AC-28, D-04-10, D-08-06, EPIC-08 §7.1, §7.2, §11, §12, C3)_
- **AC-2** Given W, then the rows of its Progress Events are unchanged and the Goal's history reads them
  as before Finalize except `finalized`, `false` → `true`; and when progress is updated in the current
  week, then it is accepted, the new Event is not marked finalized and the Events of W are unchanged.
  _(WR-AC-40, BR-017, BR-029, PRG-AC-30, 31, 33, D-05-03, C3)_
- **AC-3** Given W and W0, when a plan of W is confirmed or saved, or a plan of W0 is confirmed, then
  each is refused (E2), the account rows are unchanged, and the plan and every version of W read as
  before Finalize. _(WR-AC-40, WF-AC-27, 28, BR-020, D-06-02, D-06-14, EPIC-08 §7.1, §11, A1)_
- **AC-4** Given W as the Previous Week, when the Dashboard is read before and after Finalize and after
  every refused request, then it differs only in `finalization` (`not_finalized` → `finalized`); and
  when a Contribution and a progress update of the comparison Goal are added in the current week, then
  only that Goal's `allTimeMinutes` and `progress` differ. _(AD-AC-32, 34, 54, BR-024, D73, D-07-02,
  EPIC-07 §5, C1)_
- **AC-5** Given the finalized Reflection of W, when its answers are saved, Finalize is repeated with the
  confirmation that finalized it or an outdated one, or `DELETE` is sent to the week, its answers or
  `finalize`, then the save is refused (E3), Finalize returns the first `finalizedAt`, the `DELETE`s are
  refused (E4) and the account rows are unchanged; after these and the requests of AC-1 to AC-3 the
  review, the answers and `finalizedAt` are as right after Finalize, and `/reflections` offers no other
  operation. _(WR-AC-30, 34, 35, EPIC-08 D10, D23, D27, ADR-016 §4, NFR-003, EPIC-08 §7.1, §7.2, §12, D-08-14, D-08-15, C2)_

## Out of scope

| What | Where it belongs |
| --- | --- |
| Production code, a new endpoint or rule; a missing refusal | a defect of a delivered story: `BLOCKED` (story Notes) |
| Races of Finalize with a Contribution change, a progress update or a save of answers; a confirmation gone stale on an open week (CON-AC-41, BR-029 re-review) | US-08-09-api, `week-finalization.race.int-spec.ts` and its refusal tests |
| Goal and Project operations against the finalized review (Archive and Restore of a Goal here only prepare the CON-AC-28 case of AC-1); the `500` of a Goal without kept values (D-08-02, D-08-18) | US-08-10-api |
| `409 week_finalized` of a plan write, reachable only for a week inside the planning range | existing, seeded weeks: `focus-plans.e2e-spec.ts`, "answers 409 week_finalized for a finalized week in the range, storing no plan (AC-4)"; `focus-plan-save.e2e-spec.ts`, "answers 409 week_finalized for a week finalized after its plan was confirmed, changing nothing (AC-6)" |
| Precedence between refusals (D-04-23, D-05-26, D-06-14) | the existing e2e tests of each endpoint, unchanged |
| A repeated create with a stored `requestId`: `200`, not a refusal | D-04-24 |
| An Event in a finalized week refused at write time | unreachable: the current week cannot be finalized (EPIC-05 §2.3 item 4) |
| Deleting the account's data (BR-029 exception, FR-046, EPIC-08 D10) | the account deletion story, EPIC-09 |
| The web pages of a finalized week | the web stories of EPIC-08 |

## Design — api

### Endpoints

None added or changed. All are under `/api/v1` with a bearer session; the requests probed are under Errors.

### Request DTO and response DTO

Unchanged. The OpenAPI document and `packages/api-client` do not change.

### Errors

Each body is exactly `{ code }`. All are delivered behaviour.

| ID | Request on W (W0 where named) | Status, code | Refused by |
| --- | --- | --- | --- |
| E1 | `POST /contributions` dated in W; `PATCH /contributions/{id}` inside W, out of W, into W; `DELETE /contributions/{id}` | `409 week_finalized` | `ContributionGate.run`: `WeekLock.assertOpen` of the stored and the new date's week, before the Project and Goal locks |
| E2 | `POST` and `PUT /focus/plans/{W}`; `POST /focus/plans/{W0}` | `422 week_in_past` | `ConfirmFirstPlan`, `SavePlanChanges`: `planningRefusalOf` runs before `assertOpen` |
| E3 | `PUT /reflections/weeks/{W}/answers` | `409 week_finalized` | `SaveWeekAnswers`: `assertOpen` before the version write |
| E4 | `DELETE /reflections/weeks/{W}`, `…/answers`, `…/finalize` | `404 route_not_found` | no such route |

Accepted on the same account:

| Request | Answer |
| --- | --- |
| `POST /reflections/weeks/{W}/finalize` again | `200` with the first `finalizedAt`, nothing written (`FinalizeWeek.execute` compares nothing once a time is stored) |
| `POST /goals/{id}/archive`, then `/restore`, after Finalize | `200` each (`ArchiveGoal`, `RestoreGoal`); the Goal is active again |
| `PATCH /goals/{id}/progress` in the current week | `200`, an Event of the current week (`UpdateGoalProgress`) |

### Authorization

Unchanged (NFR-002, ADR-011).

### Domain rules

| Rule | Owner |
| --- | --- |
| Finalized state and the lock every write of a week takes (ADR-014) | `weeks` |
| Contribution, plan and answers refusals | `contributions`, `focus`, `reflections` |
| Progress Events are never edited or deleted (BR-017) | `goals` |
| Dashboard finalization and live fields | `analytics` |

### Persistence, side effects, shared vectors

None.

### Order of the setup

Projects and Goals come from fixtures; everything else goes over HTTP with a fake clock (C3). No step sets
`finalized_at` by SQL (D-08-18). The order matters, because a later step would otherwise change what an
earlier read is compared with.

| Step | Clock | What |
| --- | --- | --- |
| 1 | in W | plan v1, then v2 with other Planned Attention; Contributions; progress updates |
| 2 | in the next week, new sign-in (the access token has expired) | the current-week Contribution that AC-1 moves into W; take a confirmation of W; save its answers (the earlier confirmation is now outdated) |
| 3 | same | finalize W0 |
| 4 | same | read the plan, versions, Event history and Dashboard of W; take the confirmation; finalize W; read them again, with the review and answers; then snapshot the account rows |
| 5, only for the cases "after a Restore of the Goal" and "after all requests" | same | archive and restore a Goal with a Contribution in W; then snapshot the account rows and read the Dashboard again, before the refused changes |

So that no case passes for another reason:

- Every refused write is otherwise valid: an active, not Completed Goal; a new `requestId`; the current
  `version`; a date not after the fake today (else `422 date_in_future` answers first).
- Plan writes are valid plans: `POST` with `version: 0`, `PUT` with the current version and a changed
  Planned Attention. E2 would answer also without the finalized check (A1).
- The refused answers save sends other texts with the current `version`.
- The clock moves forward, within the access token's life, before Finalize is repeated: a week marked again
  would then answer another time.
- The snapshot of the account rows is taken after the last sign-in (it holds `auth_sessions`) and again
  after each accepted write; the Dashboard body a later case compares with is read again after each accepted
  write too. Archive and Restore are accepted writes.
- The review and answers have one baseline, the read right after Finalize (step 4), never taken again: no
  accepted write here may change them.

## Tests

| Case | Level | The test asserts |
| --- | --- | --- |
| AC-1, E1: add, edit inside, delete, move out, move in | e2e | each answers E1; account rows equal the snapshot; Dashboard equals the one read after Finalize |
| AC-1, E1: edit inside and delete, after a Restore of the Goal (CON-AC-28) | e2e | the Goal reads `archived: true` after Archive, `false` after Restore; each change answers E1; account rows and Dashboard equal those taken after the Restore |
| AC-2: after Finalize | e2e | the Event rows equal those before Finalize; each Event of W in the history differs only in `finalized`, `false` → `true` |
| AC-2: update in the current week | e2e | `200`; a new Event with the current week's `weekStart` and `finalized: false`; the Event rows of W and their history items unchanged |
| AC-3, E2: `POST` W, `PUT` W, `POST` W0 | e2e | each answers E2; account rows and Dashboard equal; `GET /focus/plans/{W}` and `…/versions` equal those read before Finalize |
| AC-4: across Finalize | e2e | the `period=previous` body after Finalize equals the one before with `finalization` replaced `not_finalized` → `finalized`; both versions are present |
| AC-4: activity in the current week | e2e | after a new Contribution and a progress update of the comparison Goal, its `allTimeMinutes` and `progress` have the new exact values in `original` and `current`; the rest of the body equals the earlier one |
| AC-5, E3: save of answers | e2e | E3; account rows and answers equal; Dashboard equal |
| AC-5: Finalize repeated, first and outdated confirmation | e2e | each `200` with the first `finalizedAt`; account rows equal |
| AC-5, E4: each `DELETE` | e2e | E4; account rows equal; Dashboard equal |
| AC-5: OpenAPI | e2e | the paths under `/reflections` and their methods are exactly: `get` of `/weeks`; `get` of `/weeks/{week}`; `get`, `put` of `/weeks/{week}/answers`; `post` of `/weeks/{week}/finalize` |
| AC-5: after all requests of AC-1 to AC-3 and AC-5 | e2e | on one account, after every request of AC-1 to AC-3 (Archive, Restore and the accepted progress update too) and then the refused save, both repeats of Finalize and the three `DELETE`s: the review and answers bodies (`finalizedAt` in the review) equal those read right after Finalize |

## Feedback addressed

Round of 2026-12-26T21:13:23Z, `spec-review.md` version 1.

| Finding | Change |
| --- | --- |
| F1 | CON-AC-28 is in AC-1 with its own e2e row; setup step 5 archives and restores the Goal over HTTP and takes the snapshot and the Dashboard after it; the Out of scope row is removed |
| F2 | the last Tests row reads the review and answers after AC-5's own requests too, against the one baseline of step 4 |

## Open points

- Test-only story: the tests pass on their first run and `tests.md` says so; no stub forces a red run
  (US-06-12-api precedent). A refusal that does not answer as above is `BLOCKED`, never a changed
  expectation.
- Models to reuse: `focus-plan-independence.e2e-spec.ts` (operation table, sign-in after the clock moves,
  OpenAPI and `404` probes) and `reflections-week-kept-review.e2e-spec.ts` (Finalize over HTTP);
  `confirmationOf` in `test/support/week-e2e.ts`.
