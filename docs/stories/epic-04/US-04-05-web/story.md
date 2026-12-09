---
id: US-04-05-web
epic: EPIC-04
layer: web
title: Contributions List page
risk: normal
depends_on: US-04-05-api
brd_refs: [FR-023, FR-045, NFR-005, NFR-006, BR-032]
epic_refs:
  [
    CON-AC-18,
    CON-AC-33,
    CON-AC-34,
    CON-AC-39,
    CON-AC-42,
    CF-08,
    D15,
    D-03-39,
    D-03-41,
    D-03-42,
    D-03-44,
    D-04-07,
  ]
version: 2
---

# US-04-05-web — Contributions List page

**As** a signed-in user **I want** a Contributions page that shows my entries of this week
**so that** I can see where my time went.

- **AC-1** Given `/contributions` from the sidebar, then a table named by the page title shows
  Date, Goal, Project, Duration, Note and Actions, newest first, dates and durations formatted in
  the page language ("Nov 23, 2026", "2 h 30 min" / "2 год 30 хв"); the Goal name links to Goal
  Details. _(CON-AC-33, CON-AC-34, ADR-020, NFR-005)_
- **AC-2** Given more than 25 rows, then **Load more** adds the next 25 with the control, pending
  state, failure line and focus of D-03-44; no page numbers. _(D15, ADR-013, D-03-39, D-03-44)_
- **AC-3** Given loading, a failed first read (Error with Try again) or the current week with no
  row ("No contributions this week" with the mockup's text "Add the time you spent on a goal, or
  change the dates to see earlier weeks." and no action), then the matching state is shown; a read
  is not retried on its own and an ended session goes through `/api/session/clear`.
  _(CON-AC-42, D-03-41, D-03-42)_
- **AC-4** Given a row of a finalized week, then it shows a "Finalized" badge under the Goal and no
  actions. _(CON-AC-18, CF-08)_
- **AC-5** Given 320 px, then the table shows Goal and Actions with "date · duration" above the
  name and Project and Note as muted lines, with no horizontal page scroll; `en` and `uk` fit.
  _(NFR-006, BR-032)_

UI: `docs/design/mockups/epic-04-contributions/01-contributions-list.html` — states Default, Load
More (+ loading, error), Empty · this week, Loading, Error, Finalized rows. Corrections: design
README → EPIC-04 → List (columns by width, no sort control); numbered pages superseded (ADR-013).
Strings: `en` + `uk`.

Notes: feature `contributions`, the first TanStack list of the feature on the shared paged-list
hook (US-00-26-web, D-04-07) over a BFF `GET` route; the query key is the list prefix plus a
fixed empty filters object; parsing and forwarding filters, and so CON-AC-39, come with
US-04-09-web (ADR-019). Filters, the range line, Add, Edit, Delete and Restore arrive with
US-04-09-web, 06-web, 04-web, 07-web, 08-web and 14-web; until then the Actions column is empty
and the empty block has no Add Contribution.
