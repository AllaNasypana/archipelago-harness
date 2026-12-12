---
id: US-05-05-api
epic: EPIC-05
layer: api
title: Keep Contributions and lifecycle apart from Progress Events
risk: normal
depends_on: US-05-04-api
brd_refs: [BR-009, BR-010, BR-011, BR-016, BR-017]
epic_refs:
  [
    PRG-AC-16,
    PRG-AC-25,
    PRG-AC-30,
    PRG-AC-33,
    PRG-AC-34,
    EPIC-04 CON-AC-31,
    EPIC-03 GOAL-AC-26,
    GOAL-AC-36,
    EPIC-02 PRJ-AC-028,
    PRJ-AC-034,
    PRJ-AC-041,
    D-02-04,
    D-03-05,
    D-04-10,
    D-05-03,
    D-05-04,
  ]
version: 2
---

# US-05-05-api — Keep Contributions and lifecycle apart from Progress Events

**As** a user **I want** my time entries, my Goals' lifecycle and my progress history to never
change each other **so that** no history is rewritten by another action.

- **AC-1** Given a Goal with Progress Events, when a Contribution of it is created, edited or
  deleted, then its progress, `version` and Progress Events are unchanged; when its progress is
  updated, then its Contributions are unchanged. _(EPIC-04 CON-AC-31 rest, D-04-10; PRG-AC-34
  Contributions part, BR-016)_
- **AC-2** Given a Goal at 100% with Events, when it is completed and then reopened, then its
  progress stays 100% and no Event is created. _(PRG-AC-25; EPIC-03 GOAL-AC-26; BR-010)_
- **AC-3** Given Archive, Restore, Complete, Reopen or Edit of a Goal, or Archive, Restore or Edit
  of its Project, then the Goal's Progress Events — in open and in finalized (seeded) weeks — are
  unchanged. _(EPIC-03 GOAL-AC-36; EPIC-02 PRJ-AC-028, PRJ-AC-034, PRJ-AC-041; D-02-04, D-03-05)_
- **AC-4** Given a week set finalized by the test, then its Events are unchanged and still listed
  with the Finalized flag; no endpoint edits or deletes a Progress Event: the OpenAPI document
  offers only `get` on the `progress-events` paths, and `PATCH` and `DELETE` of one Event answer
  `404 route_not_found` and change no Event. _(PRG-AC-16, 30, 33 in part; D-05-03)_

Notes: module `goals`; modeled on US-04-17-api: one e2e file drives every operation over HTTP,
"unchanged" is whole-row equality, a bystander Workspace is checked too. The behavior likely
holds already, so its tests may pass on their first run: TEST_FIRST records that as expected and
no code is added only to make a test fail. PRG-AC-33 through the Finalize action → EPIC-08; Weekly
Focus plans unchanged (PRG-AC-34 rest) → EPIC-06 (D-05-03, D-05-04).
