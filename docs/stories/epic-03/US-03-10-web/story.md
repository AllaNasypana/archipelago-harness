---
id: US-03-10-web
epic: EPIC-03
layer: web
title: List a Project's Goals on Project Details
risk: normal
depends_on: US-03-04-api
brd_refs: [FR-013, FR-016, NFR-005, NFR-006, BR-032]
epic_refs:
  [EPIC-02 PRJ-AC-013, EPIC-02 PRJ-AC-014, EPIC-02 PRJ-AC-029, GOAL-AC-10, D-02-01, D-03-04]
version: 2
---

# US-03-10-web — List a Project's Goals on Project Details

**As** a signed-in user **I want** Project Details to list the Project's Goals and let me add one
**so that** I see and grow what the Project contains.

- **AC-1** Given a Project with Goals, then the Goals section lists every Goal of the Project,
  archived ones included, each with its own status, in the order of the Goals List; each Name
  links to Goal Details; no row actions, no filters. _(EPIC-02 PRJ-AC-013, PRJ-AC-014,
  PRJ-AC-029)_
- **AC-2** Given an Active Project, then Create Goal is an `outline` button in the section header
  (a primary button in the "No goals yet" block) and opens `/goals/create?projectId=<id>`; an
  archived Project has no Create Goal. _(GOAL-AC-10, FR-016, BR-009)_
- **AC-3** Given a Project without Goals, then the section shows "No goals yet" with, on an
  Active Project, "Create the first goal of this project." and the primary Create Goal, and on an
  archived Project, "This project has no goals." and no action. _(EPIC-02 PRJ-AC-013, C2)_
- **AC-4** Given the section, then it follows the table rules of NFR-005 (name, row header, Tab
  only); the Project details render without waiting for the Goals; while the Goals load the
  section shows skeleton rows, and a failed read shows an error with Try again inside the
  section, the rest of the page staying usable. _(NFR-005, GOAL-AC-42, C1)_
- **AC-5** Given the page, then no horizontal scroll at 320 px; `en` + `uk`. _(NFR-006, BR-032)_

UI: `docs/design/mockups/epic-03-goals/18-project-details.html` — states Active with goals,
Active without goals, Archived. Strings: `en` + `uk`.

Notes: feature `projects` page, reading the Goals list of US-03-04-api for that Project and
every archive view (D-03-04) through the `goals` feature's public entry (`@/features/goals`,
pattern 08). The section is a table (mockup 18).
