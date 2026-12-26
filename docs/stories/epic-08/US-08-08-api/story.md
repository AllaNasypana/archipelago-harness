---
id: US-08-08-api
epic: EPIC-08
layer: api
title: Finalize a past week in one transaction
risk: high
depends_on: US-08-06-api
brd_refs: [FR-043, BR-028, BR-029, NFR-002, NFR-003]
epic_refs:
  [
    WR-AC-03,
    WR-AC-20,
    WR-AC-29,
    WR-AC-30,
    WR-AC-32,
    WR-AC-33,
    WR-AC-35,
    WR-AC-36,
    WR-AC-37,
    WR-AC-38,
    WR-AC-48,
    WR-09,
    WR-10,
    WR-11,
    WR-14,
    EPIC-06 WF-AC-31,
    D-06-02,
    BRD D30,
  ]
version: 2
---

# US-08-08-api — Finalize a past week in one transaction

**As** a signed-in user **I want** to finalize a past week **so that** its record is closed for
good.

- **AC-1** Given a pending past week of the user, when it is finalized, then the week is marked
  finalized with its time in one transaction, its saved answers stay as they are and are the
  finalized Reflection, and the answer is the week as the overview gives it with the finalized
  status and time. _(WR-AC-29; BR-029; ADR-014; D-08-15, D-08-16)_
- **AC-2** Given the current week, a future week or a week before the first week of use, then
  finalizing is refused and nothing is stored. _(WR-AC-03, 48; BR-028)_
- **AC-3** Given an older week still pending, no confirmed plan, no Contributions or no answers,
  alone or together, then the week can be finalized, and a week without saved answers gets no
  answers row. _(WR-AC-20, 36, 37, 38; WF-AC-31; D-08-16)_
- **AC-4** Given a finalized week, when Finalize is repeated, also twice at once, then the answer is
  `200` with the first status and time and nothing else happens; no endpoint reopens a week.
  _(WR-AC-30, 35; ADR-016 §4; BRD D30)_
- **AC-5** Given any step of the transaction fails, then the week is still pending and the saved
  draft is unchanged. _(WR-AC-32, 33)_

Notes:

- `risk: high`: the cross-module transaction `workflows/week-finalization/` (ADR-014; AGENTS.md §3
  rule 9). `weeks` gains "mark finalized" and the exclusive lock; the week row is locked first (api
  pattern 01).
- The check that nothing changed since the review comes in US-08-09-api, before any web story calls
  the endpoint.
- The request has no body in this story; what a confirmation covers comes with US-08-09-api
  (D-08-05).
