---
id: US-08-06-api
epic: EPIC-08
layer: api
title: Save and read the draft answers of a past week
risk: high
depends_on: US-08-01-api
brd_refs: [FR-042, BR-028, BR-029, BR-031, NFR-002, NFR-003, NFR-004]
epic_refs:
  [
    WR-AC-19,
    WR-AC-20,
    WR-AC-21,
    WR-AC-22,
    WR-AC-23,
    WR-AC-34,
    WR-AC-43,
    WR-AC-48,
    WR-05,
    WR-06,
    WR-08,
    WR-15,
    D-05-20,
    D-08-14,
    D-08-15,
  ]
version: 2
---

# US-08-06-api — Save and read the draft answers of a past week

**As** a signed-in user **I want** my answers kept on the server as I write **so that** I can leave
and come back to them.

- **AC-1** Given a pending past week, when the three answers are saved, blank ones included, then the
  draft is stored exactly as sent with a new `version`, and the read of the week's answers gives the
  latest answers and that `version`; given no save yet, then that read gives three empty answers and
  `version` 0. _(WR-AC-19, 20, 22, 23; D-08-14)_
- **AC-2** Given a draft changed since the `version` sent, or two first saves at once, then the
  later save is refused with `409 stale_write` and the stored answers stay. _(WR-AC-43; ADR-012;
  NFR-003)_
- **AC-3** Given an answer longer than 2,000 characters as sent, a CR + LF counting as two, or one
  holding a control character other than tab and line breaks, then it is refused with
  `400 validation_failed`; the shared vectors hold the boundary, line breaks and Unicode.
  _(WR-AC-21; ADR-004)_
- **AC-4** Given a finalized week, or a week that Reflection does not review, then the save is
  refused and nothing is stored. _(WR-AC-34, 48; BR-028, BR-029)_
- **AC-5** Given a draft, then only its Workspace can read or change it, and no log line holds the
  text of an answer. _(NFR-002, NFR-004)_

Notes:

- `risk: high`: a new table of `reflections` and the week lock of `weeks` in one transaction. The
  table has `workspace_id`, so it gets the revision trigger (D-05-20).
- A finalized week is seeded by the test until US-08-08-api. One `PUT` saves all three answers; the
  first save of a week sends `version` 0 (ADR-012, api pattern 01). An answer is never trimmed or
  converted, and every accepted save raises `version`. How a line break is counted is one rule for
  the api and the web, fixed by the vectors. The row stays the week's answers after the finalization
  (D-08-15).
