---
id: US-08-07-web
epic: EPIC-08
layer: web
title: Load the latest answers after a draft conflict
risk: normal
depends_on: US-08-06-web
brd_refs: [FR-042, BR-031, NFR-003, NFR-005]
epic_refs: [WR-AC-34, WR-AC-43, WR-15, EPIC-08 D31]
version: 1
---

# US-08-07-web — Load the latest answers after a draft conflict

**As** a signed-in user **I want** to be told when my answers were changed elsewhere **so that**
neither version is lost without my knowing.

- **AC-1** Given a newer draft on the server, when this page saves, then a warning banner in Your
  Reflection says so and offers Load the latest answers; the fields keep the typed text and are
  read-only, and nothing is overwritten. _(WR-AC-43; WR-15)_
- **AC-2** Given the banner, when Load the latest answers is pressed, then the server's answers
  replace the text, the fields can be edited again and the next save is accepted. _(WR-AC-43)_
- **AC-3** Given the week was finalized elsewhere, when this page saves, then the page shows the
  week as Finalized and offers no way to save. _(WR-AC-34)_

UI: `docs/design/mockups/epic-08-weekly-reflection/02-reflection-week.html` — Draft version
conflict. Corrections: README → EPIC-08 (Autosave status). Strings: `en` + `uk`.

Notes:

- No new endpoint: the refusal of US-08-06-api reaches the page through the save of US-08-06-web.
  This conflict and the finalization conflict (US-08-10-web) are separate errors with separate texts
  (epic §10.1).
