---
id: US-02-01-web
epic: EPIC-02
layer: web
title: Create Project page
risk: normal
depends_on: US-02-01-api
brd_refs: [FR-012, BR-007, NFR-003, NFR-005]
epic_refs:
  [
    PRJ-AC-002,
    PRJ-AC-003,
    PRJ-AC-004,
    PRJ-AC-005,
    PRJ-AC-006,
    PRJ-AC-007,
    PRJ-AC-008,
    PRJ-AC-040,
    D-01-09,
  ]
version: 2
---

# US-02-01-web — Create Project page

**As** a signed-in user **I want** a form to create a Project **so that** I can add a new area of
importance and see it right away.

- **AC-1** Given `/<locale>/projects/create`, then Name and Description are empty, P1, P2 and P3
  are offered with none selected, Description shows a counter "n / 1000" of its trimmed length,
  and Cancel links to `/<locale>/projects`. _(PRJ-AC-005, PRJ-BR-011, UF-01 step 2; C1, C5)_
- **AC-2** Given a Name outside 2–100 after normalization, a Description over 1,000 characters
  or no Priority, when I submit, then inline errors appear under those fields and no request is
  sent; the form accepts and rejects exactly the shared vectors of US-02-01-api.
  _(PRJ-AC-002, PRJ-AC-004, PRJ-AC-005, PRJ-AC-006; ADR-004, ADR-015)_
- **AC-3** Given a valid form, when I submit, then the submit cannot be repeated while it is
  pending, and on success the form hands the created Project to its caller (`onCreated`): on this
  page I am navigated to `/<locale>/projects/<id>` and the `['projects']` queries are invalidated;
  the onboarding step of EPIC-06 can supply its own continuation instead. _(PRJ-AC-007,
  PRJ-AC-008, PRJ-BR-021, D-01-09, D-02-13)_
- **AC-4** Given the server answers that the Name is taken, then the Name field shows the
  duplicate error and every entered value stays. _(PRJ-AC-003, FR-012)_
- **AC-5** Given a server failure or timeout, then an error is shown, the entered values stay,
  no success is shown and nothing is retried automatically. _(PRJ-AC-008, PRJ-AC-040, ADR-016 §6,
  D-01-20)_

UI: `docs/design/mockups/epic-02-projects/projects-management.png` panel 2, content area only
(app shell per D17). Priority hints follow the glossary (P1 high focus, P2 medium, P3 lower).
Strings: `en` + `uk`.

Notes: feature `projects`; the Zod schema is tested with the vectors from
`@archipelago/shared/validation-vectors` (ADR-004), and NestJS stays authoritative. The form is shared with US-02-04-web and
built for reuse by the EPIC-06 onboarding step (D-01-09: that step adds the progress indicator and
Skip Setup). Cancel → `/<locale>/projects` (C1). The `/projects` and `/projects/[id]` pages come with
US-02-02-web and US-02-03-web (D-02-13). Client helpers shared with `auth` move to `src/hooks` /
`src/lib/utils` (context R17).
