---
id: US-08-09-api
epic: EPIC-08
layer: api
title: Refuse to finalize a week that changed since its review
risk: high
depends_on: US-08-08-api
brd_refs: [FR-043, BR-029, NFR-003]
epic_refs:
  [
    WR-AC-29,
    WR-AC-31,
    WR-AC-43,
    WR-AC-44,
    WR-AC-45,
    WR-12,
    WR-16,
    EPIC-04 CON-AC-41,
    EPIC-05 PRG-AC-33,
    D-04-10,
    D-05-03,
    EPIC-08 D22,
    EPIC-08 D32,
    D-08-05,
  ]
version: 1
---

# US-08-09-api — Refuse to finalize a week that changed since its review

**As** a signed-in user **I want** a week to be finalized only as I saw it **so that** nothing I did
not review is locked.

- **AC-1** Given a Contribution, the progress or plan state of the week, or the draft changed since
  the review the user confirmed, when the week is finalized, then it is refused with its own `409`
  code, stays pending and nothing is stored. _(WR-AC-31, 44; EPIC-08 D32)_
- **AC-2** Given that refusal, when the review is read again and confirmed, then the week is
  finalized; the old confirmation is refused again. _(WR-AC-45)_
- **AC-3** Given a Contribution added, edited, deleted or moved into or out of the week at the same
  moment, then either the change is stored and Finalize is refused, or the week is finalized and the
  change is refused. _(WR-AC-29; CON-AC-41; D-04-10)_
- **AC-4** Given a progress update at the same moment, then the outcome is one of the same two, and
  finalizing itself changes no Progress Event. _(PRG-AC-33; D-05-03)_
- **AC-5** Given a save of the draft at the same moment, then the finalized Reflection holds exactly
  the answers that were confirmed. _(WR-AC-43, 44)_

Notes:

- What the confirmation is compared with covers every section the page shows: attention, Goal
  progress, time by day and the answers (D-08-05). The spec settles which response carries it and in
  what form; the server compares one version of the week, not a list of changes (mockup, Concurrent
  Changes Conflict).
- A repeat on a finalized week stays `200`, also with an out-of-date confirmation (ADR-016 §4). For
  CLARIFICATION: whether a change of something the review does not show, such as a Contribution's
  note, counts; and whether a new name or state of a Goal or Project, made between the review and
  the finalization, does. Epic D32 names neither, the week lock does not cover them, and
  US-08-10-api keeps them for good.
- Contribution, progress, plan and draft writes already take the week lock (`WeekLock.assertOpen`);
  the races use the real workflow in integration tests. An update never carries a past date
  (BR-017), so the progress race exists only around the end of the week.
