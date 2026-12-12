---
id: US-05-02-api
epic: EPIC-05
layer: api
title: Update a Goal's progress
risk: high
depends_on: US-05-01-api
brd_refs: [FR-026, BR-016, BR-017, BR-010, NFR-002, NFR-003]
epic_refs:
  [
    PRG-AC-02,
    PRG-AC-05,
    PRG-AC-06,
    PRG-AC-08,
    PRG-AC-12,
    PRG-AC-13,
    PRG-AC-14,
    PRG-AC-15,
    PRG-AC-17,
    PRG-AC-21,
    PRG-AC-22,
    PRG-AC-35,
    PRG-AC-36,
    PRG-AC-39,
    PRG-AC-40,
    D-05-01,
    D-05-05,
  ]
version: 2
---

# US-05-02-api — Update a Goal's progress

**As** a signed-in user **I want** to set a new absolute progress percentage on my Goal, with an
optional Note **so that** its progress and an immutable record of the change are saved together.

- **AC-1** Given an Active Goal I own and the `version` I read, when I send a new whole
  percentage 0–100 (higher or lower, 100 included) and an optional Note, then in one transaction
  the Goal's progress changes, its `version` increases by one, it stays Active, and exactly one
  Progress Event is appended with the previous value as persisted, the new value, the Note and a
  server timestamp; the answer is `200` with the Goal's details (new progress and `version`), not
  the Event. _(PRG-AC-06, 12,
  13, 14, 21, 22, 35; FR-026; BR-016, BR-017)_
- **AC-2** Given a percentage that is not a whole number from 0 to 100, a Note over 500 UTF-16
  units after trimming or with a control character other than tab, LF or CR, a missing or invalid
  `version`, or any timestamp or extra field, then the answer is `400 validation_failed` and
  nothing is written; a Note is trimmed at the ends and empty after trimming means no Note
  (D-05-05, as the Contribution Note); the accepted and refused values are the shared vectors the
  web imports. _(PRG-AC-02, 05, 15; ADR-004, ADR-008; D-05-05)_
- **AC-3** Given the percentage the Goal already has and its current `version`, then the save is
  refused with `422` and the code the spec names and no Event is created (with a stale `version`
  the answer is `409 stale_write`); the Event table refuses `new = previous` with a CHECK; a later
  save of another value appends a new Event and leaves every earlier one unchanged. _(PRG-AC-08, 17; BR-016)_
- **AC-4** Given a `version` that is no longer current (the Goal changed in another tab), then the
  answer is `409 stale_write` with no copy of the state, and neither the Goal nor any Event
  changes. _(PRG-AC-36, 40; ADR-012; NFR-003)_
- **AC-5** Given a Goal that does not exist or belongs to another Workspace, then the answer is
  `404 goal_not_found` or `403 forbidden` (ADR-011) and nothing is written, not even the week
  row (the check runs before the week lock); a failure after the
  Goal row changed leaves neither the new progress nor an orphan Event. _(PRG-AC-39, 40; NFR-002)_

Notes: module `goals` (module map: progress value and Progress Events). New table of Progress
Events, Workspace-scoped with the composite key to its Goal (ADR-011), `progress` 0–100 checks on
both values, an index for `(goal, timestamp, id)` (epic §8); the Goal's `progress` CHECK already
exists. One transaction in this order (ADR-014 lock order): the unlocked Goal load with the 404/403
check, the stale and unchanged checks, the timestamp from `Clock`, the
`weeks` lock (`assertOpen`) on the week of that timestamp (US-05-01-api), the `projects`
`lockOfChild`, the Goal's conditional write on `id` + `version` only (ADR-012), the Event insert. Risk `high`:
it holds the `weeks` and `projects` locks in the `goals` transaction (D-05-01, as US-04-04-api).
The refusals for Completed, Archived, an archived Project and a finalized week, and the archive
race, are US-05-03-api; this story builds the locks they rest on. Writes the shared vector set for
the percentage and the Note (ADR-004); Note rules: D-05-05 (decided). A repeat needs no
`requestId`: `version` makes it safe (ADR-016 §1, Consequences). Endpoint name and the
unchanged-value code: SPECIFICATION (epic §10 items 1, 4).
