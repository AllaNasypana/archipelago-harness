---
id: US-06-13-web
epic: EPIC-06
layer: web
title: Create the first Project in the onboarding wizard
risk: normal
depends_on: null
brd_refs: [FR-007, FR-012, FR-045, FR-050, NFR-005]
epic_refs:
  [
    EPIC-01 ONB-AC-04,
    EPIC-01 ONB-AC-07,
    EPIC-01 ONB-AC-08,
    EPIC-01 ONB-AC-09,
    EPIC-01 ONB-AC-10,
    EPIC-01 ONB-AC-18,
    EPIC-01 ONB-AC-19,
    EPIC-01 ONB-AC-20,
    EPIC-01 ONB-AC-21,
    EPIC-01 ONB-AC-22,
    EPIC-01 ONB-AC-24,
    EPIC-01 UI-AC-07,
    EPIC-01 UI-AC-08,
    D-01-01,
    D-01-09,
    D-02-23,
    D-06-04,
    D-06-05,
  ]
version: 2
---

# US-06-13-web — Create the first Project in the onboarding wizard

**As** a newly registered user **I want** Welcome to lead me to create my first Project **so
that** I start with a structure instead of an empty app.

- **AC-1** Given Welcome, then it offers Create First Project, which opens step 1 at
  `/onboarding/project`; Skip for Now stays. _(ONB-AC-04, 07; UI-AC-07; UI-05)_
- **AC-2** Given a step, then the wizard has no sidebar: a card with the logo, Skip Setup and a
  progress indicator of three steps with this one marked, around the Create Project form the
  product uses, with its EPIC-02 validation. _(UI-AC-08; ONB-AC-08, 18; FR-045; README → EPIC-06 →
  Onboarding wizard; D-01-09)_
- **AC-3** Given a valid Project, when it is saved, then it is stored and step 2 opens with its id
  in the URL; it stays when the user later skips or leaves. _(ONB-AC-09, 10; D-01-09)_
- **AC-4** Given Skip Setup, then the Dashboard opens directly, nothing is created and nothing
  saved is undone; with a changed form, Unsaved Changes asks first. _(ONB-AC-19…22, 24; FR-050;
  D-02-23)_
- **AC-5** Given Back, then Welcome opens by a normal navigation (Unsaved Changes first when the
  form changed); given step 1 opened directly by a signed-in user, then it renders, with no
  onboarding state stored. _(FR-007 D42; EPIC-01 ONB-07; D-06-05, D-01-23)_

UI: `docs/design/mockups/epic-06-weekly-focus/ui-05-welcome.html` — Welcome with Create First
Project; `ui-15-create-first-project.html` — states Default, Validation, Saving, Save failed, Skip
Setup with unsaved changes. Corrections: README → EPIC-06 → Onboarding wizard (replaces
`onboarding-journey.png`); App shell → no sidebar on onboarding. Strings: `en` + `uk`.

Notes: route group `(onboarding)`; the feature folder of the wizard is not in the module map and
is named at SPECIFICATION. Calls only Create Project of EPIC-02 (`DONE`), so `depends_on` is
null. D-06-05 is decided as (c): no state, so the risk stays `normal`. Step 2
(`/onboarding/goal`) comes with US-06-14-web; no placeholder here. Justified size exception: the
wizard frame comes with its first step.
