---
id: US-03-03-web
epic: EPIC-03
layer: web
title: Preselect the Project on Create Goal
risk: normal
depends_on: US-03-01-api
brd_refs: [FR-016, BR-009, BR-011, NFR-002, NFR-006, BR-032]
epic_refs: [GOAL-AC-10, GOAL-AC-40, GOAL-AC-42, GOAL-AC-44]
version: 2
---

# US-03-03-web — Preselect the Project on Create Goal

**As** a signed-in user coming from a Project **I want** Create Goal to start with that Project
**so that** I do not have to pick it again, and a broken link never lets me past the rules.

- **AC-1** Given `/goals/create?projectId=<id>` of my Active Project, then that Project is
  preselected and can still be changed; the back link and Cancel return to that Project.
  _(GOAL-AC-10, GF-02)_
- **AC-2** Given a `projectId` that is not a UUID, unknown, archived or of another Workspace, then
  the form opens with no Project selected and one warning banner whose text is the same for every
  reason. The banner stays while the page is open, also after a Project is chosen.
  _(GOAL-AC-44, NFR-002)_
- **AC-3** Given I have no Active Project, then a "Create a project first" block with a way to
  Create Project replaces the form, whatever the `projectId`; no banner is shown.
  _(GOAL-AC-42, BR-009)_
- **AC-4** Given a Project archived while the form was open, when I submit, then an error is shown
  under the Project field, that Project is no longer offered, and my other values are kept — also
  when no Project is left to choose. _(GOAL-AC-40, BR-009)_
- **AC-5** Given these states, then they have no horizontal scroll at 320 px and their texts exist
  in `en` and `uk`. _(NFR-006, BR-032)_

UI: `docs/design/mockups/epic-03-goals/06-create-goal.html` — states From Project, Project
archived meanwhile, Project not available, No active project. Corrections: §6.1 5 (no
`/projects/[id]/goals/create`); design README → EPIC-03 "Create from a Project". Strings: `en` +
`uk`.

Notes: feature `goals`, on the page of US-03-01-web; the server stays the authority
(US-03-01-api AC-4). The Create Goal button on Project Details is US-03-10-web.
