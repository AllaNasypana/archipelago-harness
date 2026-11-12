---
id: US-01-02-web
epic: EPIC-01
layer: web
title: Welcome screen
risk: normal
depends_on: null
brd_refs: [FR-007]
epic_refs:
  [
    ONB-AC-04,
    ONB-AC-05,
    ONB-AC-06,
    ONB-AC-18,
    ONB-AC-19,
    ONB-AC-20,
    ONB-AC-23,
    ONB-AC-29,
    UI-AC-06,
    UI-AC-07,
    UI-05,
  ]
version: 1
---

# US-01-02-web — Welcome screen

**As** a newly registered user **I want** a Welcome screen I can skip **so that** I can start
using the app right away.

- **AC-1** Given a signed-in user opens Welcome, then it shows in the centered layout without
  sidebar, with **Skip for Now**. _(ONB-01, UI-AC-06, UI-AC-07, UI-05)_
- **AC-2** Given Skip for Now, then Dashboard opens immediately and nothing is created.
  _(ONB-AC-06, ONB-AC-19, ONB-AC-20)_
- **AC-3** Given an Unverified user, then Welcome and Skip for Now work the same and the
  verification status does not change. _(ONB-AC-05, ONB-AC-23, ONB-AC-29)_
- **AC-4** Given the user has left Welcome, then no later page or sign-in offers it again.
  _(ONB-07, D11)_

UI: `docs/design/mockups/epic-01-auth/sign-in-welcome.png`, first panel of
`onboarding-journey.png` (content area only). Corrections: no sidebar and no "Go to Dashboard"
button (C11; `general/workspace-welcome-screen.png` superseded); **Create First Project** ships
with the EPIC-06 onboarding steps (D-01-01). Strings: `en` + `uk`.

Notes: `features/auth`; layout from US-00-03-web; no API call. Registration opens Welcome
(US-01-03-web), normal sign-in never does (LOGIN-02).
