---
id: US-07-06-web
epic: EPIC-07
layer: web
title: Guide a Current Week without a plan to the next step
risk: normal
depends_on: US-07-05-web
brd_refs: [FR-007, FR-038, BR-014, BR-022, BR-025, NFR-005, NFR-006]
epic_refs:
  [
    AD-AC-25,
    AD-AC-27,
    AD-AC-28,
    AD-AC-29,
    AD-AC-51,
    AD-AC-52,
    AD-07,
    EPIC-01 ONB-AC-25,
    EPIC-01 ONB-AC-26,
    EPIC-01 ONB-AC-27,
    EPIC-01 ONB-AC-28,
    EPIC-01 UI-18,
    D-01-02,
    D57,
    D58,
  ]
version: 2
---

# US-07-06-web — Guide a Current Week without a plan to the next step

**As** a user without a plan this week **I want** the Dashboard to offer the step that fits what I
have **so that** I can start without guessing.

- **AC-1** Given the current week has tracked time and no confirmed plan, then Tracked Time is
  shown with No Weekly Plan and a link to the week's Contributions; Create Weekly Plan leads to
  Weekly Focus of that week only when an eligible Goal exists, and otherwise the block links to
  Goals, or to Projects when no Project is Active. _(AD-AC-25, 28, 29; AD-07; D-07-04)_
- **AC-2** Given no plan and no Contributions this week and an eligible Goal, then the Empty
  Dashboard offers Create Weekly Plan and Add Contribution, which opens `/contributions` with its
  dialog. _(AD-AC-27…29, 51; D57)_
- **AC-3** Given no Project, then the Empty Dashboard offers Create First Project, and neither
  Create Weekly Plan nor Add Contribution. _(AD-AC-29; ONB-AC-25, 28; FR-007)_
- **AC-4** Given at least one Active Project and no Goal, then the Empty Dashboard names the Project when
  there is one, or the number of Projects, and offers Create First Goal; no Projects panel is
  shown. _(AD-AC-52; ONB-AC-26, 28; D58)_
- **AC-5** Given no plan and no Contributions this week and no eligible Goal, then with an Active
  Project and Goals a block links to all Goals, and with Projects of which none is Active a block
  links to all Projects, whether or not Goals exist; neither offers Create Weekly Plan nor Add
  Contribution. _(AD-AC-29; D-07-04; README → EPIC-07)_

UI: `docs/design/mockups/epic-07-alignment-dashboard/05-dashboard-empty.html` — No Weekly Plan +
Activity, Empty Dashboard (eligible Goal; no Project; one Project without a Goal; several Projects
without Goals; no eligible Goal). Corrections: README → EPIC-07, Foundations → Messages, Actions.
Strings: `en` + `uk`.

Notes: feature `analytics`. No new endpoint: the existing reads of active Projects, Goal counts
and eligible Goals answer it, and only when the week has no plan (D-07-03). ONB-AC-27: only saved
records are shown. A Workspace with archived Projects only is D-07-04 (DECIDED). A failed read behind
the next step: with tracked time the block has no action, with no time the page shows its Load
error (clarification C1).
