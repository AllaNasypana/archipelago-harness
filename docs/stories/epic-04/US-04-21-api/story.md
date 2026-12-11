---
id: US-04-21-api
epic: EPIC-04
layer: api
title: Refuse a new Goal Deadline before today
risk: normal
depends_on: null
brd_refs: [BR-008, BR-018, FR-016, FR-018, FR-021, NFR-002]
epic_refs: [EPIC-03 GOAL-AC-06, EPIC-03 GOAL-AC-11, EPIC-03 GOAL-AC-20, D-04-18, D-04-14, D-03-16]
version: 2
---

# US-04-21-api — Refuse a new Goal Deadline before today

**As** a signed-in user **I want** the server to refuse a Goal Deadline I set or change to a day
before today **so that** a new Deadline is never already past, while a Deadline that has passed
since I set it stays as it is.

- **AC-1** Given Create Goal, when the Deadline is before today, then the Goal is not created and
  the answer is an ADR-008 error on `deadline`; a Deadline of today or later, `null` or absent is
  accepted as before. The refusal comes after `404 project_not_found` / `403 forbidden` and
  `409 project_archived` and before the insert (C2). _(BR-008, EPIC-03 GOAL-AC-06, D-04-18)_
- **AC-2** Given Update Goal and a Deadline different from the stored one, when the new Deadline
  is before today, then nothing is saved (no field, no `version` change) and the answer is the
  same error as AC-1; today or later is saved. The order is `409 project_archived` →
  `409 goal_archived` → `409 stale_write` → this refusal → the write; "different from the stored
  one" compares with the Goal at the request's `version` (C1).
  _(BR-008, EPIC-03 GOAL-AC-06, GOAL-AC-20)_
- **AC-3** Given Update Goal and a stored Deadline that is now before today, when the request
  leaves the Deadline unchanged (the same date as stored), then the Goal is saved with that
  Deadline and the other changes; clearing the Deadline (`null`) is always accepted.
  _(BR-008, EPIC-03 GOAL-AC-06, D-04-18)_
- **AC-4** Given any of the above, then "today" is the Workspace's today as the `weeks` contract
  reports it (US-04-02-api), the same today the Overdue flag uses (FR-021), and a boundary test
  proves the day before today refused and today accepted around a non-UTC day change.
  _(BR-018, ADR-014, D-04-14, D-04-18)_
- **AC-5** Given a refusal, then its code is stable, documented in OpenAPI and present in the
  regenerated client, so the web form can name the Deadline field; format errors on `deadline`
  stay `400 validation_failed` (D-03-16). _(ADR-008, NFR-002, EPIC-03 GOAL-AC-11)_

Notes: module `goals` (Create Goal and Update Goal use cases), which already reads today from
the `weeks` contract (`get-goal`); no migration, no new endpoint, no cross-module write, so
`risk: normal`. The check is a use-case rule against the server's today, not a transport
format rule: `deadlineVectors` (D-03-16) stays format-only, no new vector set is written, and the
web does not mirror the check in Zod (its DatePicker's first day and the api's error cover it,
US-04-21-web); a vector note that still says "a past date is allowed" is reworded to describe
format only. Status (`400` with `fieldErrors` or `422`) and the code are SPECIFICATION's
(ADR-008). "Unchanged" compares with the Goal as read under the write's lock and `version`
(ADR-012); an absent `deadline` on Update is `null` (the delivered contract), so it clears and is
accepted. Supersedes the "past allowed" part of D-03-16 (D-04-18).
