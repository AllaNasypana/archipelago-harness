---
id: US-08-05-web
epic: EPIC-08
layer: web
title: Read the week by Goal and choose the Goals shown
risk: normal
depends_on: US-08-04-web
brd_refs: [FR-041, BR-032, NFR-005, NFR-006]
epic_refs: [WR-AC-56, WR-AC-57, EPIC-08 §5.3, D76]
version: 2
---

# US-08-05-web — Read the week by Goal and choose the Goals shown

**As** a signed-in user **I want** the same time as a table and a way to leave Goals out **so that**
I can read the exact minutes and look at the Goals I care about.

- **AC-1** Given Weekly Attention, when By goal is chosen, then a table of Goals and days shows the
  time of each cell, also as a step of one hue, and "–" for a day without time; below 640 px the
  name of a Goal stands above its seven cells and the table keeps its table roles. _(WR-AC-56)_
- **AC-2** Given a chip per Goal, when a Goal is switched off, then it leaves both views, the other
  Goals keep their colours, and the cards, the comparison and Goal Progress do not change.
  _(WR-AC-57)_
- **AC-3** Given a Goal switched off, then Select all shows every Goal again; it is disabled while
  all are shown. _(WR-AC-57)_
- **AC-4** Given more than eight Goals, then the ninth and further ones stand together as Other
  goals in both views, as one row and one chip whose cells take the same steps and scale as a
  Goal's, and are switched off and on together. _(WR-AC-57)_
- **AC-5** Given a chosen view or filter, then the URL does not change, a background re-read of
  the page keeps them, and a reload opens By day with every Goal. _(epic §5.3)_

UI: `docs/design/mockups/epic-08-weekly-reflection/02-reflection-week.html` — Weekly Attention By
goal, A goal filtered out. Corrections: README → EPIC-08 (Weekly Attention), Foundations → Tables,
Mobile. Strings: `en` + `uk`.

Notes:

- No endpoint: the data of US-08-04-api are already on the page, so the story depends on the web
  story whose section it extends.
- The mockup does not draw Other goals in the By goal grid or in the chips: how it looks there is
  settled in `clarification.md` (C2; `context.md` R11).
