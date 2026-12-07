---
id: US-03-17-web
epic: EPIC-03
layer: web
title: Load the Projects List 50 rows at a time
risk: normal
depends_on: US-03-16-web
brd_refs: [FR-013, NFR-005, NFR-006, BR-032]
epic_refs:
  [
    EPIC-02 PRJ-BR-026,
    EPIC-02 PRJ-AC-046,
    EPIC-02 PRJ-AC-009,
    EPIC-02 PRJ-AC-010,
    EPIC-02 PRJ-AC-011,
    EPIC-02 PRJ-AC-015,
    GOAL-AC-42,
    D-03-39,
    D-03-45,
  ]
version: 3
---

# US-03-17-web — Load the Projects List 50 rows at a time

**As** a signed-in user with many Projects **I want** the Projects List to show its first 50 rows
and load the rest on request, the same way as the Goals List, **so that** a large Workspace opens
quickly and I still reach every Project.

- **AC-1** Given more than 50 Projects in the selected filter (Active, Archived or All), when I
  open the Projects List, then it shows the first 50 in the default order (P1→P3, then Name) with
  their Goals count, and a Load More control below the table; with 50 or fewer, it shows every
  Project and no control. _(PRJ-AC-046, PRJ-BR-026, PRJ-AC-009…011, D-03-39)_
- **AC-2** Given the list shows Load More, when I select it with the pointer, Enter or Space, then
  the next Projects (up to 50), each with its Goals count, are added below the rows shown, in list
  order, with no duplicate and no gap; while they load, the rows shown stay usable and only the
  control is pending; the control stays while Projects remain and disappears after the last one.
  No row loads on scroll, and the list is not virtualized. _(PRJ-AC-046, PRJ-BR-026, ADR-013 →
  Web (amended 2026-12-05), NFR-005)_
- **AC-3** Given I loaded more rows, when I change the filter, refresh the page or open a shared
  link, then the list starts again from the first 50 Projects of the URL's filter; the URL carries
  the filter, never a cursor, and the rows of one filter are never shown for another.
  _(PRJ-BR-026, ADR-013 → Web, PRJ-AC-011)_
- **AC-4** Given Load More fails, or the session ended meanwhile, then the rows already shown stay
  and the failure is shown with the copy, retry and ended-session path settled by US-03-16-web.
  _(PRJ-AC-015, GOAL-AC-42, ADR-019 → Amendment (2026-12-05); mockup 17 "Load More · error")_
- **AC-5** Given the move to TanStack Query, then the delivered Empty, Loading and Error states of
  the first rows stay, and the header Create Project is hidden while the first rows load and when
  the first page of Active or All is empty, shown otherwise, with no second read; nothing scrolls
  sideways at 320 px; every new text exists in `en` and `uk`. _(PRJ-AC-015, NFR-006, BR-032,
  D-03-45)_

UI: `docs/design/mockups/epic-03-goals/17-projects-list.html`: Active, All, and the states **Load
More**, **Load More · loading** and **Load More · error**;
`docs/design/mockups/epic-02-projects/01-projects-list.html` (Empty, Loading, Error). The control:
design README → EPIC-03 → **Load More**, as US-03-16-web settles its PROPOSAL items (label,
pending label, failure copy, focus after loading). Corrections: design README → EPIC-02 → List
("The list shows 50 rows, then Load More", PRJ-BR-026) and EPIC-03 → Projects (D-02-01). Strings:
`en` + `uk`.

Notes:

- **Source:** owner, 2026-12-05 (D-03-39), written into EPIC-02 PRJ-BR-026 and PRJ-AC-046 (EPIC-02
  revision log: "delivered in EPIC-03 by US-03-17-web"), ADR-013 → Unpaged lists and → Web
  (amended 2026-12-05) and ADR-019 → Amendment (2026-12-05), which names this story: until it is
  accepted the Projects List stays a gate list. Split at HUMAN_BACKLOG_APPROVAL: this story
  repeats on the Projects List the mechanic US-03-16-web builds on the Goals List.
- **`depends_on` a web story**, by the owner's word: no new endpoint (`GET /projects` already
  takes `limit` and `cursor`, generated `ListProjectsData`); the dependency is the mechanic, its
  ended-session and retry rules and the Load More control settled in US-03-16-web's spec and the
  patterns it promotes. This story reuses them and settles nothing new; its CLARIFICATION asks
  only what the Projects List adds (the filter instead of the Goals filters, the Goals counts).
- **Risk `normal`**, confirmed by the owner at CLARIFICATION: the BFF `GET` read and its
  ended-session handling are settled and built by US-03-16-web (`high`); this story follows them.
- **Goals counts:** each loaded Project shows its count, read by the BFF `GET /api/projects`
  together with the page from `GET /goals/counts` (D-03-45); a failed counts read fails the page;
  Create Goal invalidates the Projects list; the api does not change.
- **Order stays the API's** (ADR-018); the web never sorts.
- **Out of scope:** the Goals List (US-03-16-web); `hasAnyGoal` and the other unpaged readers of
  `GET /projects` (Create Goal Project select, Goals List Project filter options; ADR-013 →
  Unpaged lists amendment, ADR-019 → Amendment "Still a server gate"), D-03-39.
- **Keyboard runbook:** no P-* row covers Load More; the keyboard part of AC-2 is a manual check at
  this story's HUMAN_ACCEPTANCE unless a later ops story adds the rows.
