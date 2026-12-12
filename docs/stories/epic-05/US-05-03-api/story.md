---
id: US-05-03-api
epic: EPIC-05
layer: api
title: Refuse progress for a locked Goal or week
risk: normal
depends_on: US-05-02-api
brd_refs: [FR-026, BR-009, BR-010, BR-011, BR-017, NFR-003]
epic_refs:
  [
    PRG-AC-24,
    PRG-AC-26,
    PRG-AC-27,
    PRG-AC-28,
    PRG-AC-31,
    PRG-AC-39,
    PRG-AC-40,
    EPIC-03 GOAL-AC-25,
    GOAL-AC-29,
    EPIC-02 PRJ-AC-026,
    D-02-02,
    D-03-05,
    D-05-03,
  ]
version: 2
---

# US-05-03-api — Refuse progress for a locked Goal or week

**As** a user **I want** a progress change refused while the Goal is Completed or archived, its
Project is archived or the week is finalized **so that** locked outcomes and closed weeks never
change.

- **AC-1** Given a Completed Goal, then a progress update is refused with `409` and the code the
  spec names; nothing is written. After Reopen the same update succeeds. _(PRG-AC-24, EPIC-03
  GOAL-AC-25, BR-010)_
- **AC-2** Given an Archived Goal, or a Goal whose Project is archived (both archived included),
  then the update is refused with `409` and the code of the state that blocks it, in the order the
  spec names (Project first, as BR-011 restores); nothing is written. After the needed Restores
  (Project, then Goal) the update succeeds. _(PRG-AC-26, 27, 28; EPIC-03 GOAL-AC-29; EPIC-02
  PRJ-AC-026; BR-009, BR-011)_
- **AC-3** Given the week of the save time finalized by the test (unreachable through the UI,
  C14), then the update is refused with `409` and the spec's code, and nothing is written; given
  only earlier weeks finalized, the update succeeds and its Event belongs to the current week.
  _(PRG-AC-31, §2.3.3–4, C14, D-05-03)_
- **AC-4** Given an Archive of the Project or of the Goal, or a Complete of the Goal, running at
  the same time as a progress update, when both finish, then they are serialized by the locks:
  either the update commits first and the other action runs against the committed state (Archive
  succeeds; Complete is refused with `409 goal_progress_below_100`), or the other action commits
  first and the update is refused with that state's code; never both half-applied. _(EPIC-02 §13.7, D-02-02; PRG-AC-40; NFR-003)_

Notes: module `goals`; the locks are taken by US-05-02-api, this story adds the checks under them
and the codes (ADR-008; epic §10 item 4). The archive race follows the EPIC-03
`*.archive-race.int-spec.ts` files; the refusal order is `409 week_finalized` →
`409 project_archived` → `409 goal_archived` → `409 goal_completed` → `409 stale_write` →
`422 goal_progress_unchanged` (clarification C1; Archive and Complete increase `version`,
ADR-012; D-02-02). Finalized weeks are seeded (D-05-03).
