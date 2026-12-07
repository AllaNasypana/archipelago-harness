---
id: US-03-16-web
epic: EPIC-03
layer: web
title: Load the Goals List 50 rows at a time
risk: high
depends_on: null
brd_refs: [FR-017, NFR-005, NFR-006, BR-032]
epic_refs: [GOAL-AC-12, GOAL-AC-13, GOAL-AC-14, GOAL-AC-19, GOAL-AC-42, GOAL-AC-45, D-03-39, D-03-41, D-03-42, D-03-43, D-03-44]
version: 4
---

# US-03-16-web — Load the Goals List 50 rows at a time

**As** a signed-in user with many Goals **I want** the Goals List to show its first 50 rows and
load the rest on request **so that** a large Workspace opens quickly and I still reach every Goal.

- **AC-1** Given more than 50 Goals match the view and filters of the URL, when I open the Goals
  List, then it shows the first 50 in the default order and a Load More control below the table;
  with 50 or fewer, it shows every Goal and no control. The Project filter still offers every
  Project, as delivered. _(GOAL-AC-45, GOAL-AC-12…14, epic §3.1, D-03-39)_
- **AC-2** Given the list shows Load More, when I select it with the pointer, Enter or Space, then
  the next Goals (up to 50) are added below the rows shown, in list order, with no duplicate and
  no gap; while they load, the rows shown stay usable and only the control is pending (spinner,
  label kept, focus kept); the control stays while Goals remain and disappears after the last one;
  after a load the focus stays on the control, or, when the control goes away, moves to the name
  link of the first new row. No row loads on scroll, and
  the list is not virtualized. _(GOAL-AC-45, epic §3.1, ADR-013 → Web (amended 2026-12-05),
  NFR-005, D-03-44)_
- **AC-3** Given I loaded more rows, when I change a filter, refresh the page or open a shared
  link, then the list starts again from the first 50 Goals of the URL's filters; the URL carries
  the filters, never a cursor, and the rows of one filter set are never shown for another. Coming back to the list with Back or
  the sidebar link keeps the rows already loaded and refreshes them.
  _(epic §3.1, GOAL-AC-19, ADR-013 → Web, clarification C1)_
- **AC-4** Given Load More fails, then the rows already shown stay, one line "Couldn't load more
  goals." appears under the table and the control becomes Try again, which repeats the same
  request; a failed read is not retried on its own. Given the session ended meanwhile, then the
  page goes through `/api/session/clear` to Session Expired or Login, and the BFF `GET` changes no
  session state. _(GOAL-AC-42, ADR-019 → Amendment (2026-12-05), D-03-41, D-03-42, D-03-44;
  mockup 01 "Load More · error")_
- **AC-5** Given the move to TanStack Query, then the delivered Empty, filtered Empty, Loading and
  Error states of the first rows stay; nothing scrolls sideways at 320 px; every new text exists
  in `en` and `uk`. The header Create Goal and the choice between "No goals yet" and "No goals
  match these filters" come from one `hasAnyGoal` read when the URL has no filter; Try again in
  the first-rows Error state reloads the list. _(GOAL-AC-42, NFR-006, BR-032, D-03-43)_

UI: `docs/design/mockups/epic-03-goals/01-goals-list.html`: Default, Filtered, Empty, Loading,
Error as delivered, and the states **Load More**, **Load More · loading** and **Load More ·
error**. The control: design README → EPIC-03 → **Load More** (an `outline` button centered under
the table, full width below `sm`, absent when no rows remain; on a failure one error line under
the table and the button becomes Try again; shared button variants, web pattern 9a). The README
marks the label, the pending label, the failure copy and the focus after loading as **PROPOSAL
until this story's CLARIFICATION**. Corrections: design README → EPIC-03 → List. Strings: `en` +
`uk`.

Notes:

- **Source:** owner, 2026-12-05 (D-03-39), written into epic §3.1 and GOAL-AC-45, ADR-013 →
  Unpaged lists and → Web (amended 2026-12-05), ADR-019 → Amendment (2026-12-05). Split at
  HUMAN_BACKLOG_APPROVAL (owner, 2026-12-05): this story builds the whole mechanic on the Goals
  List; US-03-17-web repeats it on the Projects List and depends on this one. Risk `high`
  confirmed by the owner.
- **No api change.** `GET /goals` already takes `limit` (1–100) and `cursor` (generated
  `ListGoalsData`), so `depends_on: null`. Order stays the API's (ADR-018); the web never sorts.
- **First TanStack list of the project** (ADR-019 → Outgrowing a gate; its Amendment names this
  story: until it is accepted the Goals List stays a gate list). The whole list mechanic is
  settled and built here, in the `goals` feature folder, so US-03-17-web reuses it: the BFF `GET`
  route, the query hook and its key (the normalized filters, epic §3.1, GOAL-AC-19), the Load More
  control. ADR-019 → Amendment moves its two open details onto this story: how a BFF `GET` read
  reports an ended session without changing session state in a `GET` handler (web patterns §11
  vs §7), and the retry setting of read queries. Both are asked at this story's CLARIFICATION and
  promoted at its HUMAN_ACCEPTANCE (D-03-39), so US-03-17-web, EPIC-04 and EPIC-05 reuse them.
  Where a piece that US-03-17-web needs lives (feature folder or shared) is decided at PLANNING.
- **Mockup notes are proposals here:** mockup 01 "Load More · error" says an ended session
  "leaves through Session Expired" and Try again "repeats the same request; nothing is retried
  automatically (ADR-016)". Both touch the two ADR-019 details, so they are options for
  CLARIFICATION, not settled rules.
- **Behaviour that changes with the move:** a filter change runs in a transition, so the skeleton
  rows shown today during a filter change may give way to the current list staying visible; the
  spec states which. Fresh data after a mutation: the Goals List query is invalidated (epic →
  dependencies, "Fresh data after mutations").
- **Settled at CLARIFICATION (2026-12-07):** D-03-41 (ended session in a BFF `GET` read),
  D-03-42 (read queries: no retry, no refetch on focus), D-03-43 (one `hasAnyGoal` read, amends
  D-03-24), D-03-44 (Load More copy, pending, focus). The mockup notes "leaves through Session
  Expired" and "nothing is retried automatically" are read as D-03-41 and D-03-42.
- **Questions for CLARIFICATION (asked):** the two ADR-019 details; the four README PROPOSAL items (label,
  pending label, failure copy, focus after loading: on the control, or on the first new row when
  the control goes away). The answers bind US-03-17-web too.
- **Out of scope** (stay unpaged, read as today, ADR-013 → Unpaged lists amendment and ADR-019 →
  Amendment "Still a server gate"): the Projects List (US-03-17-web), the Project select of Create
  Goal (`require-active-projects`), the Project filter options of the Goals List
  (`require-all-projects`), the Goals section of Project Details (US-03-10-web).
- **Keyboard runbook:** `docs/runbooks/keyboard-verification.md` has no row for Load More;
  US-03-15-ops (`READY`) does not re-run GL-* for it. The keyboard part of AC-2 is a manual check
  at this story's HUMAN_ACCEPTANCE unless a later ops story adds the rows.
