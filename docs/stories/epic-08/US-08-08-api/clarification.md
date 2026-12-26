---
artifact_type: clarification
story: US-08-08-api
layer: api
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-26T10:58:33Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-08/US-08-08-api/story.md, version: 2 }
---

# US-08-08-api — Clarification

## Questions

### Q1 [data] — What `reflections` writes at finalization

- **Status:** answered
- **Question:** AC-1 and ADR-014 say the finalization stores the Reflection; D-08-15 says the saved
  answers row already is the Reflection's answers and is not copied. What does `reflections` do in
  the transaction, above all for a week with no answers row?
- **Why it matters:** it fixes the `reflections` contract, what AC-1 and AC-5 can assert, and what
  the answers read gives after a finalization without answers (`version` 0 or 1).
- **Recommended:** it writes nothing. The saved row, untouched, is the stored Reflection once the
  week is finalized; with no row none is created and the read keeps giving three blank answers at
  `version` 0 (D-08-14). The one write is the mark on the week.
- **Answer:** "yes, writes nothing"
- **Decision:** `reflections` writes nothing in the finalization; no blank answers row is created;
  the only write is the mark on the week (D-08-16).

### Q2 [response] — What the `200` carries

- **Status:** answered
- **Question:** What does the `200` carry?
- **Why it matters:** the response DTO, the published contract, and whether US-08-09-web must read
  again after a success.
- **Recommended:** the week as the overview gives it: `weekStart`, `weekEnd`, `timeZone`,
  `status: "finalized"`, `finalizedAt` (`PastWeekResponseDto`).
- **Answer:** "yes, the week as the overview gives it"
- **Decision:** the `200` carries `weekStart`, `weekEnd`, `timeZone`, `status: "finalized"` and
  `finalizedAt`, the shape of a past week in the overview; no review and no answers.

### Q3 [scope] — Request body before US-08-09-api

- **Status:** answered
- **Question:** Does the request carry anything before US-08-09-api, for example the draft
  `version`?
- **Why it matters:** until then a call finalizes, for good, whatever is stored at that moment.
- **Recommended:** no body. US-08-09-api settles the form of the confirmation as a whole (D-08-05)
  and adds it as a required part; no web story calls the endpoint before that (D-08-01).
- **Answer:** "yes, no body"
- **Decision:** the request has no body in this story; US-08-09-api adds what a confirmation
  covers as a required part.

## Decisions

- D-08-16 (Q1): the finalization writes nothing to the answers; a week without an answers row
  keeps none — recorded in the epic's decisions.md.
- C1 (Q2): the `200` is the past week as the overview gives it, with `status: "finalized"` and
  `finalizedAt`.
- C2 (Q3): the request has no body; the confirmation comes with US-08-09-api.

## Assumptions

- None.

## Out of scope

- The check that nothing changed since the review, and any request body (US-08-09-api).
- The kept review of a finalized week (US-08-10-api).
- Races of the finalization against a Contribution, progress, plan or answers change (US-08-09-api,
  US-08-11-api); this story covers two finalizations at once.
- A blank answers row, an outbox event, a log line, a reopen endpoint.

## Needs an ADR

- None.

## Spec checklist

- Endpoint `POST /api/v1/reflections/weeks/{week}/finalize`, `SessionGuard`, no body, `200` for the
  first call and a repeat; the controller and use case in `workflows/week-finalization/`.
- Response: `weekStart`, `weekEnd`, `timeZone`, `status: "finalized"`, `finalizedAt` (C1).
- Errors: `400 validation_failed` with `fieldErrors.week` = `calendar_date`, `monday` or
  `week_not_reviewable` (D-08-12); no `403`, `404` or `409`.
- Order of the steps: Workspace, eligibility, exclusive lock, state, mark; a refusal creates no week
  row (R4).
- `weeks`: create-and-lock `FOR UPDATE` in one step and "mark finalized"; the time from `Clock`
  read after the lock is held (R3, R5); every class that extends `WeekRepository` follows.
- `reflections`: what `contracts/` publishes for the workflow (the eligibility check); no write to
  the answers, no row created (D-08-16).
- Repeat and two calls at once: the stored time is read under the lock, nothing is written, the
  Workspace revision rises once (R6, R7).
- Failure: the transaction rolls back; the week is open, no week row is left when there was none,
  the answers row and its `version` are unchanged (R10).
- No migration, no outbox event, no log line; `openapi.json` and the generated client regenerated
  (R8, R12).

## Story changes

Edits to story.md, applied after confirmation:

- AC-1 changed to: Given a pending past week of the user, when it is finalized, then the week is
  marked finalized with its time in one transaction, its saved answers stay as they are and are the
  finalized Reflection, and the answer is the week as the overview gives it with the finalized
  status and time. _(WR-AC-29; BR-029; ADR-014; D-08-15, D-08-16)_
- AC-3 changed to: Given an older week still pending, no confirmed plan, no Contributions or no
  answers, alone or together, then the week can be finalized, and a week without saved answers gets
  no answers row. _(WR-AC-20, 36, 37, 38; WF-AC-31; D-08-16)_
- Notes added: the request has no body in this story; what a confirmation covers comes with
  US-08-09-api (D-08-05).
