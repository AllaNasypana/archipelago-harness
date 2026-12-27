---
id: US-08-07-web
epic: EPIC-08
layer: web
title: Load the latest answers after a draft conflict
risk: normal
depends_on: US-08-06-web
brd_refs: [FR-042, BR-031, NFR-003, NFR-005]
epic_refs: [WR-AC-34, WR-AC-43, WR-15, EPIC-08 D31]
version: 2
---

# US-08-07-web — Load the latest answers after a draft conflict

**As** a signed-in user **I want** to be told when my answers were changed elsewhere **so that**
neither version is lost without my knowing.

- **AC-1** Given a save refused because a newer draft is on the server, when the answers read after
  it differ from what this page saved, then a warning banner in Your Reflection says so and offers
  Load the latest answers; the fields keep the typed text and are read-only, and nothing is
  overwritten. When that read fails, the page shows Save Failed with Retry, as before.
  _(WR-AC-43; WR-15)_
- **AC-2** Given the banner, when Load the latest answers is pressed, then the server's answers
  replace the text, the fields can be edited again and the next save is accepted. _(WR-AC-43)_
- **AC-3** Given the week was finalized elsewhere, when this page saves, then the page shows the
  week as Finalized and offers no way to save. _(WR-AC-34)_
- **AC-4** Given the banner, when Load the latest answers cannot read the answers, then the banner,
  the typed text and the read-only fields stay, an error toast says so and Load can be pressed again.
  _(WR-AC-43; FR-049)_
- **AC-5** Given the banner, when the week is finalized elsewhere, then the banner of a finalized week
  replaces it: the text stays read-only and Load is no longer offered. _(WR-AC-34)_

UI: `docs/design/mockups/epic-08-weekly-reflection/02-reflection-week.html` — Draft version
conflict. Corrections: README → EPIC-08 (Autosave status). Strings: `en` + `uk`.

Notes:

- No new endpoint: the refusal of US-08-06-api reaches the page through the save of US-08-06-web.
  This conflict and the finalization conflict (US-08-10-web) are separate errors with separate texts
  (epic §10.1).
