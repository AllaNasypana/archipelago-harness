---
id: US-04-23-web
epic: EPIC-04
layer: web
title: Choose a Project to narrow the Goals in Add Contribution
risk: normal
depends_on: US-04-22-web
brd_refs: [FR-022, FR-050, FR-051, BR-032, NFR-005, NFR-006]
epic_refs: [CON-AC-01, CON-AC-02, CF-01, D-04-32, D-04-33, D-04-41, D-04-05, D-03-46, D-03-37]
version: 2
---

# US-04-23-web — Choose a Project to narrow the Goals in Add Contribution

**As** a user adding time from the Contributions List **I want** to pick a Project first **so
that** I find the Goal among that Project's Goals only.

- **AC-1** Given Add Contribution opened from the Contributions List, then the dialog has a Project
  select above Goal that offers the Projects of the Goals the dialog offers (D-04-33) in the API
  Project order (D-04-41); no Project is chosen, the focus starts on Project, and the Goal select
  offers every Goal that can receive a Contribution, labelled as before. _(D-04-32, D-04-33,
  D-04-41, D-04-05, CF-01)_
- **AC-2** Given no Goal chosen, when I choose a Project, then the Goal select offers only that
  Project's Goals. _(D-04-32 item 1)_
- **AC-3** Given no Project chosen, when I choose a Goal, then the Project select shows that Goal's
  Project and the Goal select offers that Project's Goals. _(D-04-32 item 2)_
- **AC-4** Given a Goal chosen, when I change the Project, then the Goal stays when it belongs to
  the new Project; otherwise the Goal is cleared and the Goal select offers the new Project's
  Goals. Given a refused save after which the chosen Project is no longer offered, then no Project
  is chosen and the Goal select offers every Goal. _(D-04-32 item 3)_
- **AC-5** Given the Project select, then it is the shared `Select` with the field surface, label
  "Project" and placeholder "Select a project" in `en` and `uk`, no required marker; Enter on it
  closed opens its list and does not save (D-03-37, FR-051); a chosen Project alone makes Esc, an
  outside click and the close control ask Stay on Page / Discard Changes (FR-050, D-04-41); the
  dialog fits at 320 px without horizontal page scroll; Save sends only the Goal, as before, and a
  missing Goal is still the Goal's error (CON-AC-02). _(D-03-46, FR-050, FR-051, BR-032, NFR-006,
  CON-AC-02)_

UI: `docs/design/mockups/epic-04-contributions/06-add-contribution.html` — states Default, Filled,
Validation (the Project select is not drawn: backlog → Open questions). Corrections: D-04-32 adds
the Project select; D-04-33 what it offers. Strings: `en` + `uk` (the Project label and its
placeholder).

Notes: feature `features/contributions` (the Add form and its state, `use-contribution-form`),
built on the delivered Add dialog (US-04-04-web) and its Goal read: `requireContributionForm`
reads every Active, not archived Goal through `listGoals`, which follows every page, and each Goal
carries its Project, so no api change is needed. If SPECIFICATION finds that read insufficient, a
backlog amend adds a `goals` api story. Settled at CLARIFICATION: D-04-41 (order, first focus, unsaved change); no "All projects"
option; the Goal option label is unchanged. The Goal Details Add and Edit dialogs are US-04-24-web.
