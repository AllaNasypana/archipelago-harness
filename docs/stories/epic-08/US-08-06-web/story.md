---
id: US-08-06-web
epic: EPIC-08
layer: web
title: Write the reflection answers with autosave
risk: normal
depends_on: US-08-06-api
brd_refs: [FR-042, BR-031, BR-032, NFR-005, NFR-006]
epic_refs:
  [
    WR-AC-19,
    WR-AC-20,
    WR-AC-21,
    WR-AC-22,
    WR-AC-23,
    WR-AC-24,
    WR-AC-25,
    WR-05,
    WR-06,
    WR-07,
    WR-08,
    Screen 05,
    Screen 06,
    Screen 07,
    D-05-19,
  ]
version: 2
---

# US-08-06-web — Write the reflection answers with autosave

**As** a signed-in user **I want** to answer three questions without a save button **so that** I
think about the week and not about losing text.

- **AC-1** Given a pending week, then Your Reflection shows the three approved questions as optional
  fields, each with its count against 2,000; a field takes no more at the limit and says so, and
  drops control characters other than tabs and line breaks. _(WR-AC-19, 20, 21; Screen 05)_
- **AC-2** Given a changed answer, when one second passes without typing, the field loses the focus
  or the user leaves the page, then it is saved without an action; the heading reads Saving… from
  the change and Saved only after the server confirms it. _(WR-AC-22, 24; Screen 06)_
- **AC-3** Given a failed save, then Save Failed and Retry are shown and the typed text stays; Retry
  or a new change saves it, and a save the server already holds counts as saved. Given the week was
  finalized elsewhere, then the fields are read-only under a warning banner, with no Retry.
  _(WR-AC-24, 25; Screen 07)_
- **AC-4** Given a saved draft, when the week is opened again, then its latest answers are shown;
  given the answers cannot be read, then the section shows an error with Try again and the review
  stays. _(WR-AC-23)_
- **AC-5** Given text not yet saved, when the page re-reads its data, then the text and the caret
  stay. _(D-05-19)_

UI: `docs/design/mockups/epic-08-weekly-reflection/02-reflection-week.html` — Editing answers
(Saving…), Saved, Answer at the limit, Autosave failed. Corrections: README → EPIC-08 (Autosave
status). Strings: `en` + `uk`.

Notes:

- Builds on the week page of US-08-02-web. No Save button, no Discard Changes and no Unsaved Changes
  dialog (epic §6; BRD FR-050, Not covered). When a save starts, what is sent on leaving and what a
  save that cannot succeed shows are decided in clarification.md (C1–C4).
- The web never repeats a failed save by itself (ADR-016 §6). The rule of 2,000 characters imports
  the shared vectors (ADR-004).
- Out of scope: the version conflict banner (US-08-07-web), the answers of a finalized week
  (US-08-09-web; a week that opens finalized has no Your Reflection section here), Finalize Week.
