---
id: US-02-09-web
epic: EPIC-02
layer: web
title: Show the Goals count under the name on narrow screens
risk: normal
depends_on: null
brd_refs: [FR-013, NFR-005, NFR-006, BR-032]
epic_refs: [PRJ-AC-009, PRJ-BR-002, D-02-01]
version: 2
---

# US-02-09-web — Show the Goals count under the name on narrow screens

**As** a signed-in user on a phone **I want** the Projects list to fit my screen with each
Project's Goals count still visible **so that** I read the whole row without scrolling sideways.

- **AC-1** Given the Projects list in a viewport narrower than 640 px (`sm`), then the table has
  no Goals column (neither header nor cell) and each row shows the Goals count as a small muted
  line under the Project name (and under the Archived badge line, where shown), e.g. "Goals: 0"
  (`Цілі: 0` in `uk`) per D-02-01. _(PRJ-BR-002, PRJ-AC-009; design README → EPIC-02 "List")_
- **AC-2** Given a viewport 640 px or wider, then the table shows the Goals column as delivered
  by US-02-02-web and no count line under the name. _(PRJ-BR-002, PRJ-AC-009)_
- **AC-3** Given a 360 px wide viewport with long Project names, in the Active, Archived and All
  filters and in the loading state, then neither the page nor the table scrolls horizontally, and
  the loading skeleton follows the same columns as the table: below 640 px each skeleton row
  shows a small bar under the name bar in place of the Goals cell. _(PRJ-AC-009, NFR-006)_
- **AC-4** Given a screen reader below 640 px, then each row's count is read with its Project
  (the line is text, not color or an icon alone), and the Name link keeps the Project name as its
  accessible name. _(NFR-005)_
- **AC-5** Given either locale, then the count line is `Goals: {count}` in `en` and `Цілі: {count}` in
  `uk`. _(BR-032)_

UI: no mockup for the narrow layout (design README → EPIC-02 "List": "no mockup, this
correction wins"); wider screens follow `docs/design/mockups/epic-02-projects/01-projects-list.html`
as delivered. Strings: one count line in `en` + `uk` (copy: `Goals: {count}` / `Цілі: {count}`, clarification C1).

Notes: feature `projects`, presentation only: `ProjectTable`, `ProjectTableFrame` and
`ProjectTableFallback` (`features/projects/components`); no BFF, query or api change
(`depends_on: null`). The count stays `0` until EPIC-03 supplies real Goals (D-02-01 b,
PRJ-AC-012 deferred). Row actions keep their delivered breakpoints (View hidden below `sm`).
Owner decision 2026-11-28 (commit d5c51b7) in PRJ-BR-002, PRJ-AC-009 and the design README.

Candidate questions for CLARIFICATION:

- **C1** _(answered: clarification Q1 → C1)_ Copy of the count line in `en` and `uk`. The count is always `0` in EPIC-02; the i18n
  layer has no plural forms today (`uk` needs one/few/many: "1 ціль", "2 цілі", "5 цілей"). Build
  the plural forms now, or a `0`-only text that EPIC-03 replaces when real counts arrive?
