---
id: US-06-15-web
epic: EPIC-06
layer: web
title: Set the first Weekly Focus in the onboarding wizard
risk: normal
depends_on: US-06-02-api
brd_refs: [FR-007, FR-018, FR-028, BR-019, FR-050, NFR-005]
epic_refs:
  [
    EPIC-01 ONB-AC-15,
    EPIC-01 ONB-AC-16,
    EPIC-01 ONB-AC-17,
    EPIC-01 ONB-AC-18,
    EPIC-01 ONB-AC-19,
    EPIC-01 ONB-AC-20,
    EPIC-01 ONB-AC-21,
    D-01-01,
    D-01-09,
    D-06-04,
  ]
version: 2
---

# US-06-15-web — Set the first Weekly Focus in the onboarding wizard

**As** a newly registered user **I want** to set the focus of my first week in the wizard **so
that** I finish onboarding with a plan.

- **AC-1** Given step 3 at `/onboarding/weekly-focus?project=<p>&goal=<g>` with an Active Goal of
  the Active Project `project` and no plan for the current week, then it names the current week and
  shows the plan form of this epic with that Goal as a row with an empty field, under the 1–5 Goals
  rule and with no "up to 3" limit; any other `goal`, or a week that already has a plan, opens the
  Dashboard. _(ONB-AC-15; EPIC-01 ONB-05; FR-007; D-01-09; D-06-05; D-06-36)_
- **AC-2** Given a valid plan, when Confirm and Finish is pressed, then it is confirmed as the
  Original v1 of the current week and the Dashboard replaces the step; the step is not reopened
  afterwards, and a week that got a plan meanwhile opens the Dashboard with a warning.
  _(ONB-AC-17; FR-028; README → EPIC-06 → Onboarding wizard)_
- **AC-3** Given Skip Setup, then the Dashboard opens with no plan stored and the Project and Goal
  kept; with a changed form, Unsaved Changes asks first. _(ONB-AC-16, 18…21; FR-050)_
- **AC-4** Given Back, then step 2 reads "Review your first goal" with the saved Goal in the Edit
  Goal form; saving updates that Goal and never creates a second one, also after going further
  back: step 1 and Welcome keep the Goal and return to this form. _(FR-007 D42; FR-018)_

UI: `docs/design/mockups/epic-06-weekly-focus/ui-17-set-weekly-focus.html` — states Default,
Allocation 100%, Needs Review, Invalid value, No goals, Saving, Save failed, Skip Setup with
unsaved changes. Corrections: README → EPIC-06 → Onboarding wizard, Plan form. Strings: `en` +
`uk`.

Notes: route group `(onboarding)`; reuses the plan form of US-06-02-web with the checks of
US-06-04-web and US-06-05-web, all earlier in the backlog. Calls the confirm of US-06-02-api.
