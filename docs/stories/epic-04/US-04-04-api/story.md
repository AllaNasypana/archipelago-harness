---
id: US-04-04-api
epic: EPIC-04
layer: api
title: Create a Contribution
risk: high
depends_on: null
brd_refs: [FR-022, BR-012, BR-013, BR-014, BR-015, NFR-002, NFR-003]
epic_refs:
  [
    CON-AC-01,
    CON-AC-02,
    CON-AC-04,
    CON-AC-05,
    CON-AC-07,
    CON-AC-08,
    CON-AC-12,
    CON-AC-13,
    CON-AC-14,
    CON-AC-15,
    CON-AC-16,
    CON-AC-17,
    CON-AC-40,
    CON-AC-41,
    epic §11,
    D-04-03,
    D-04-08,
    D-04-12,
  ]
version: 4
---

# US-04-04-api — Create a Contribution

**As** a signed-in user **I want** to record time I spent on one of my Goals on a day **so that**
my actual attention is based on what I really did.

- **AC-1** Given my eligible Goal (US-04-03-api), a date not after today, `durationMinutes`
  1–1440, an optional note of at most 500 characters and a `requestId` (UUID), when I create a
  Contribution, then it is stored with its `requestId` and the answer is `201` with the
  Contribution (Goal, date, duration, note, `version` 1) and without `requestId`; several for the
  same Goal and day are allowed. _(FR-022, BR-012, CON-AC-01, 02, 04, 05, 08, D-04-03, ADR-016 §3,
  D-04-12)_
- **AC-2** Given a missing Goal, date, duration or `requestId`, a duration of 0 or 1441, a note of
  501 characters, a malformed date or a `requestId` that is not a UUID, then the answer is
  `400 validation_failed` with the field named and nothing is stored; the accept/reject vectors
  of duration and note are published for the web (ADR-004). _(CON-AC-02, 04, 05, CON-AC-40,
  ADR-016 §3)_
- **AC-3** Given a date after today (today in the timezone of the current week), a finalized
  week, or a Goal the eligibility contract refuses (Completed, archived, Project archived, not
  active on that date; the pre-creation exception applies), then the answer is a `409` or `422`
  whose code names the reason ("Future dates are not allowed", "Week finalized", "Goal was not
  active on this date" and the lifecycle reasons) and nothing is stored.
  _(BR-013, BR-014, BR-015, CON-AC-07, 12…17)_
- **AC-4** Given a Goal of another Workspace the answer is `403 forbidden`, an unknown Goal `404`,
  no valid session `401`; the week check and the Goal check run in the same transaction as the
  insert, so a finalization or an archive at the same moment cannot slip between check and write.
  _(NFR-002, ADR-011, CON-AC-40, CON-AC-41)_

Notes: new module `contributions` (Prisma `app.contributions`: own new table, `workspace_id`,
integer minutes, `version`) using the `weeks` contract (US-04-01-api) and the `goals` eligibility
contract (US-04-03-api). The migration that creates the table also creates `request_id` and its
unique index `(workspace_id, request_id)` exactly as ADR-016 §3 (`request_id uuid NOT NULL`);
Create takes the required `requestId` and stores it but has no repeat behaviour: the repeat is
US-04-16-api, right after this story, with no migration of its own (D-04-12 item 7). Adds one
internal function of the module that Edit (US-04-07-api) and Delete
(US-04-08-api) reuse: it locks the weeks given to it (one or more, ascending, lock order ADR-014),
checks the Goal through the eligibility contract and runs the caller's write, all in one
transaction (D-04-12); its signature is SPECIFICATION's. Risk `high`: the first use case that holds
the week lock and the Goal/Project lock in one transaction, and a new module. Writes the shared
vectors `contributionVectors` (duration, note). Exact statuses and codes are SPECIFICATION's; the
epic's three messages are web copy. Finalized weeks are seeded (D-04-10). Promote at
HUMAN_ACCEPTANCE: module map `contributions` delivered.
