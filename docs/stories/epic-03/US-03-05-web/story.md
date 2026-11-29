---
id: US-03-05-web
epic: EPIC-03
layer: web
title: Filter the Goals List through the URL
risk: normal
depends_on: US-03-04-api
brd_refs: [FR-017, NFR-005, NFR-006, BR-032]
epic_refs: [GOAL-AC-14, GOAL-AC-15, GOAL-AC-16, GOAL-AC-17, GOAL-AC-18, GOAL-AC-19, GOAL-AC-42]
version: 1
---

# US-03-05-web — Filter the Goals List through the URL

**As** a signed-in user **I want** to filter my Goals by archive view, status, Project and
Priority, and share or reload the result **so that** I find the Goals I care about.

- **AC-1** Given the Goals List, then the archive view is a row of pill links (Active, Archived,
  All) and Status, Project and Priority are native selects; the Project select lists every
  Project, archived ones marked "(archived)". _(GOAL-AC-14; design README → EPIC-03 "Filters")_
- **AC-2** Given a filter change, then the URL gets `view`, `status`, `projectId`, `priority` and
  the list changes without a full page reload; filters combine. _(GOAL-AC-15, GOAL-AC-16)_
- **AC-3** Given a reload or Back / Forward, then the filters and the list come from the URL; with
  no `view` the Active view is shown. _(GOAL-AC-17, GOAL-AC-19, D14)_
- **AC-4** Given a filter parameter in the URL, then Clear filters removes them; an invalid value
  never breaks the page and is handled as settled at US-03-04-api. _(GOAL-AC-18)_
- **AC-5** Given no result, then the Archived view shows "No archived goals" and any other filter
  "No goals match these filters", both with Clear filters; in the All view an archived row has
  the Archived badge and keeps its Status; no horizontal scroll at 320 px. _(GOAL-AC-42, NFR-006)_

UI: `docs/design/mockups/epic-03-goals/01-goals-list.html` — states Filtered, All, Archived,
Empty · Archived, Empty · filtered. Corrections: "Active" is both a view and a status (design
README → EPIC-03 "Filters"). Strings: `en` + `uk`.

Notes: feature `goals`; one Zod schema parses the URL on both sides (web-patterns §4); filter
changes are `Link`s and the `<Suspense>` fallback replaces the list (ADR-019, web-patterns §6).
The Project select reads the delivered Projects list (`all`).
