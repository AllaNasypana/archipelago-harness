---
id: US-04-11-web
epic: EPIC-04
layer: web
title: Show a Goal's Contributions on Goal Details
risk: normal
depends_on: US-04-06-api
brd_refs: [FR-022, FR-023, BR-010, BR-011, NFR-005, BR-032]
epic_refs: [CON-AC-15, CON-AC-16, CON-AC-33, CF-02, D-04-04]
version: 1
---

# US-04-11-web — Show a Goal's Contributions on Goal Details

**As** a signed-in user **I want** to see the time logged on a Goal on its page **so that** I
know how much attention it got without opening the list.

- **AC-1** Given a Goal with Contributions, then the Contributions section of Goal Details shows
  the total time and the number of entries, and the five newest entries (Date, Duration, Note)
  with no row actions. _(CF-02, design README → From Goal Details)_
- **AC-2** Given the section, then a link opens `/contributions?goalId=<id>&to=<today>`, with
  today from the server, so the list shows every Contribution of the Goal. _(D-04-04)_
- **AC-3** Given a Goal with no Contribution, then the section says so. _(mockup 07 No
  contributions)_
- **AC-4** Given the section fails to load, then only the section shows an error with Try again
  and the rest of Goal Details stays usable; counts use plural messages in `en` and `uk`.
  _(NFR-005, BR-032, ADR-020)_

UI: `docs/design/mockups/epic-04-contributions/07-goal-details.html` — states Active with
contributions, No contributions, Completed goal, Archived goal, Project archived (the section
only; no Add Contribution yet). Corrections: design README → EPIC-04 → From Goal Details; EPIC-03
§6.1 correction 8 (no tabs, no Activity feed). Strings: `en` + `uk`.

Notes: features `goals` (Goal Details composes the section) and `contributions` (the section),
replacing the empty section of US-03-02-web. Entries from US-04-05-api (`goalId`, `to`, limit 5),
totals from US-04-06-api, today from US-04-02-api. The section is a TanStack read over a BFF `GET`
route: it changes in place after an Add on the same page (US-04-12-web; ADR-019). Justified size
exception: the Goal Details page (`goals`) composes a section of `contributions`. The section's error copy is settled at CLARIFICATION if the mockup has none.
