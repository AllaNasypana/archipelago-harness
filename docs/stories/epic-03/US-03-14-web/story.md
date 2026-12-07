---
id: US-03-14-web
epic: EPIC-03
layer: web
title: Lock the Project on Create Goal from a Project
risk: normal
depends_on: null
brd_refs: [FR-016, FR-050, FR-051, BR-009, NFR-002, NFR-006, BR-032]
epic_refs: [GOAL-AC-08, GOAL-AC-10, GOAL-AC-40, GOAL-AC-42, GOAL-AC-44, D-03-36, D-03-38]
version: 2
---

# US-03-14-web — Lock the Project on Create Goal from a Project

**As** a signed-in user creating a Goal from a Project **I want** that Project fixed on the form
**so that** the Goal lands where I started and I cannot move it to another Project by mistake.

- **AC-1** Given `/goals/create?projectId=<id>` of my Active Project, opened from the Create Goal
  button of Project Details or loaded directly, then the Project is shown as text, the same way
  Edit Goal shows it, cannot be changed and is not a Tab stop; the back link and Cancel return to
  that Project. _(GOAL-AC-10, D-03-36, GF-02)_
- **AC-2** Given that form with valid values, when I submit, then the Goal is created in that
  Project and its Goal Details opens; Enter in Name moves the focus to Priority; the locked
  Project alone is no change, so leaving asks nothing. _(GOAL-AC-08, FR-051, FR-050)_
- **AC-3** Given a `projectId` that is not usable (not a UUID, unknown, archived, of another
  Workspace), or no Active Project at all, then the delivered behaviour stays: the empty,
  changeable select under one warning banner, or the "Create a project first" block.
  _(GOAL-AC-44, NFR-002, BR-009)_
- **AC-4** Given the locked Project is archived while the form is open, when I submit, then no
  Goal is created, the refusal is shown at the Project, my other values are kept and the Project
  becomes a select of my remaining Active Projects with none selected (empty, with the refusal,
  if none are left); the back link and Cancel still return to that Project.
  _(GOAL-AC-40, BR-009, D-03-38)_
- **AC-5** Given these states, then they have no horizontal scroll at 320 px and every new text
  exists in `en` and `uk`. _(NFR-006, BR-032, GOAL-AC-42)_

UI: `docs/design/mockups/epic-03-goals/13-edit-goal.html` — the read-only Project of Edit Goal is
the reference for the locked Project; `06-create-goal.html` — states From Project (its Project
select is superseded by D-03-36), Project archived meanwhile, Project not available, No active
project. Corrections: §6.1 5; design README → EPIC-03 "Create from a Project" ("stays changeable"
superseded by D-03-36). Strings: `en` + `uk`.

Notes: feature `goals`, on the page of US-03-01-web and US-03-03-web (both `DONE`); reuses the
Project text of Edit Goal (`goal-project-text`). Replaces US-03-03-web AC-1 "can still be
changed"; its AC-2 and AC-3 stay as delivered. The server stays the authority (US-03-01-api); no
api or BFF change, so `depends_on: null`. The D-01-09 reuse of the form is kept. D-03-36 Promote
(design README sentence, mockup 06 From Project) at this story's HUMAN_ACCEPTANCE. Runbook rows
GF-1 and GP-2 are rewritten and re-run by US-03-15-ops.
