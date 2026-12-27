---
id: US-08-01-web
epic: EPIC-08
layer: web
title: Choose a past week on the Reflection page
risk: normal
depends_on: US-08-01-api
brd_refs: [FR-040, BR-028, BR-032, NFR-005, NFR-006]
epic_refs:
  [
    WR-AC-01,
    WR-AC-02,
    WR-AC-04,
    WR-AC-36,
    WR-AC-46,
    WR-AC-49,
    WR-01,
    Screen 01,
    Screen 16,
    D59,
    D62,
  ]
version: 2
---

# US-08-01-web — Choose a past week on the Reflection page

**As** a signed-in user **I want** one page that lists my past weeks **so that** I see which ones
still wait for my reflection.

- **AC-1** Given a signed-in user, when Reflection is opened from the sidebar, then `/reflection`
  shows a table of the past weeks, newest first, with the week as a link to its page, the status
  badge Pending Reflection or Finalized, and the time of finalization in the week's timezone.
  _(WR-AC-01, 02, 04, 49)_
- **AC-2** Given more than 25 past weeks, then Load more adds the next page; while it loads it is
  not pressed twice, and when it fails the shown rows stay with an alert and Try again. _(WR-AC-49;
  ADR-013)_
- **AC-3** Given an account in its first week, then an empty state gives the date the first week
  ends and says that its reflection appears then, with no action. _(WR-AC-46; D59)_
- **AC-4** Given the table has at least one row, then one line above it says that weeks can be
  finalized in any order and that a pending week does not block the current week, and every row
  links to its week whatever the status of the weeks before it. _(WR-AC-36; Screen 16)_
- **AC-5** Given the first page is being read or its read failed, then skeleton rows or the error
  block with Try again is shown. _(Screen 01; Foundations → Messages)_

UI: `docs/design/mockups/epic-08-weekly-reflection/01-reflection-overview.html` — Overview, Load
more, Loading more, Load more failed, No past week yet, Loading, Load error. Corrections: README →
EPIC-08 (Overview), Foundations → Tables, Badges, Messages, Mobile. Strings: `en` + `uk`.

Notes:

- First code of the web feature `reflections`. A paged list is read by TanStack Query through a BFF
  `GET` (ADR-013, ADR-019). No filter and no figures of a week (README → EPIC-08).
- The browser checks make past weeks with the command of US-00-41-api.
- The week page itself is US-08-02-web: until then the row links lead to this same page.
