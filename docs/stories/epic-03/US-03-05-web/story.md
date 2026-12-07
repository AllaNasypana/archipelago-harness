---
id: US-03-05-web
epic: EPIC-03
layer: web
title: Filter the Goals List through the URL
risk: normal
depends_on: US-03-04-api
brd_refs: [FR-017, NFR-005, NFR-006, BR-032]
epic_refs: [GOAL-AC-14, GOAL-AC-15, GOAL-AC-16, GOAL-AC-17, GOAL-AC-18, GOAL-AC-19, GOAL-AC-42]
version: 2
---

# US-03-05-web — Filter the Goals List through the URL

**As** a signed-in user **I want** to filter my Goals by archive view, status, Project and
Priority, and share or reload the result **so that** I find the Goals I care about.

- **AC-1** Given the Goals List, then the archive view is a row of pill `Link`s (Active, Archived,
  All) and Status, Project and Priority are native selects whose change navigates with
  `router.push` (one history entry, no scroll jump); the Project select lists every Project,
  archived ones marked "(archived)", and "All …" options use normal text. _(GOAL-AC-14; design
  README → EPIC-03 "Filters"; C1, C5)_
- **AC-2** Given a filter change, then the URL gets `view`, `status`, `projectId`, `priority` and
  the list changes without a full page reload; filters combine. _(GOAL-AC-15, GOAL-AC-16)_
- **AC-3** Given a reload or Back / Forward, then the filters and the list come from the URL; with
  no `view` the Active view is shown. _(GOAL-AC-17, GOAL-AC-19, D14)_
- **AC-4** Given a filter parameter in the URL, then Clear filters is shown when the normalized
  filters differ from the default and removes them; an invalid value, or a `projectId` that
  matches no Project, is treated as no filter without rewriting the URL and never breaks the
  page. _(GOAL-AC-18, D-03-20; C3, C4)_
- **AC-5** Given no result, then `view=archived` alone shows "No archived goals" and any other
  filter "No goals match these filters", both with Clear filters; an empty default view shows
  "No goals yet" (no filters) only when the Workspace has no Goal, else the filter row and "No
  goals match these filters" without Clear filters; either read failing shows the Error block
  with Try again; in the All view an archived row has the Archived badge and keeps its Status; no
  horizontal scroll at 320 px. _(GOAL-AC-42, NFR-006, D-03-24; C2, C6)_

UI: `docs/design/mockups/epic-03-goals/01-goals-list.html` — states Filtered, All, Archived,
Empty · Archived, Empty · filtered. Corrections: "Active" is both a view and a status (design
README → EPIC-03 "Filters"). Strings: `en` + `uk`.

Notes: feature `goals`; one Zod schema parses the URL on both sides (web-patterns §4); pills and Clear filters are `Link`s, selects use
`router.push`; the list changes only by navigation, and the `<Suspense>` fallback replaces the list (ADR-019, web-patterns §6).
The Project select reads the delivered Projects list (`all`).
