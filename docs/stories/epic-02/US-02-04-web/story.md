---
id: US-02-04-web
epic: EPIC-02
layer: web
title: Edit Project page
risk: normal
depends_on: US-02-04-api
brd_refs: [FR-014, BR-007, NFR-003, NFR-005]
epic_refs: [PRJ-AC-016, PRJ-AC-017, PRJ-AC-019, PRJ-AC-020, PRJ-AC-040]
version: 3
---

# US-02-04-web — Edit Project page

**As** a signed-in user **I want** to edit an Active Project from its page **so that** I can
rename it or change its Priority or Description.

- **AC-1** Given my Active Project, when I choose Edit on its Details or its list row, then
  `/<locale>/projects/<id>/edit` shows the form filled with its current values; an Archived
  Project offers no Edit action, and its edit URL redirects to its Details, which show it Archived.
  _(PRJ-AC-016, PRJ-BR-007, PRJ-BR-015)_
- **AC-2** Given an edit, then validation and the duplicate-name error behave as on Create (same
  form, same shared vectors). _(PRJ-AC-017)_
- **AC-3** Given a valid change, when I save, then I land on the page Edit was started from — the
  Projects list in the filter it showed when Edit was chosen on a list row, otherwise the Project's
  Details — with a success message; Cancel and the back link return to the same page with nothing
  changed. _(PRJ-AC-019, PRJ-BR-022 as changed by D-02-20, UF-03, C9)_
- **AC-4** Given the Project was changed since the form loaded, when I save, then nothing is
  overwritten, a "changed elsewhere" warning shows above the form and the form holds the reloaded
  values, from which a new save starts; given it was archived since, when I save, then nothing is
  saved and I land on its Details with a warning that my changes weren't saved. _(PRJ-AC-020,
  UF-03 step 6, ADR-012, D-02-17)_
- **AC-5** Given a server failure or timeout, then the submit cannot be repeated while pending,
  an error is shown, the entered values stay, no success is shown and nothing is retried
  automatically. _(PRJ-AC-040, ADR-016 §6, D-01-20)_

UI: `docs/design/mockups/epic-02-projects/04-edit-project.html`, content area only
(app shell per D17). Strings: `en` + `uk`.

Notes: feature `projects`; reuses the Create form of US-02-01-web. First `409 stale_write`
handling in the web: web-patterns §7 gains it at HUMAN_ACCEPTANCE (ADR-012). Archived case and
conflict handling: clarification C1–C3.
