---
id: US-06-14-web
epic: EPIC-06
layer: web
title: Create the first Goal in the onboarding wizard
risk: normal
depends_on: US-06-13-web
brd_refs: [FR-007, FR-014, FR-016, FR-050, NFR-005]
epic_refs:
  [
    EPIC-01 ONB-AC-10,
    EPIC-01 ONB-AC-11,
    EPIC-01 ONB-AC-12,
    EPIC-01 ONB-AC-13,
    EPIC-01 ONB-AC-14,
    EPIC-01 ONB-AC-18,
    EPIC-01 ONB-AC-19,
    EPIC-01 ONB-AC-21,
    EPIC-01 ONB-AC-24,
    D-01-01,
    D-01-09,
    D-06-04,
    D-06-05,
    D-06-35,
    D-06-36,
  ]
version: 2
---

# US-06-14-web — Create the first Goal in the onboarding wizard

**As** a newly registered user **I want** to create my first Goal in the Project I just made
**so that** I have something to focus on.

- **AC-1** Given step 2 at `/onboarding/goal`, then the Create Goal form of EPIC-03 is shown with
  the Project of step 1 chosen, in the wizard frame with step 2 marked. _(ONB-AC-10, 11, 12;
  D-01-09)_
- **AC-2** Given a valid Goal, when it is saved, then it is stored in that Project and step 3
  opens with the ids in the URL; it stays when the user later skips or leaves. _(ONB-AC-13, 14)_
- **AC-3** Given Back from step 2, by the wizard's button or the browser's, then step 1 reads
  "Review your first project" with the saved Project in the Edit Project form: unchanged, Save and
  Continue moves on without a save; changed, it updates that Project and moves on; Back from it
  opens Welcome, whose Create First Project opens the same form again; a second Project is never
  created. _(FR-007 D42; FR-014; D-06-35; README → EPIC-06 → Onboarding wizard)_
- **AC-4** Given Skip Setup or Back with a changed form, then Unsaved Changes asks first; Skip
  Setup opens the Dashboard and keeps every saved record. _(ONB-AC-18, 19, 21, 24; FR-050)_
- **AC-5** Given step 2 or the reopened step 1 with a `project` id that is missing, unknown, of
  another Workspace, malformed or archived, then the Dashboard opens; when Save and Continue is
  refused because the Project was archived meanwhile, then the warning toast is shown and the
  Dashboard opens. _(D-06-05 (c); D-06-36; PRJ-AC-020)_

UI: `docs/design/mockups/epic-06-weekly-focus/ui-16-create-first-goal.html` — states Default,
Validation, Deadline calendar, Saving, Save failed, Skip Setup with unsaved changes;
`ui-15-create-first-project.html` for the reopened step. Corrections: README → EPIC-06 →
Onboarding wizard. Strings: `en` + `uk`.

Notes: route group `(onboarding)`, the wizard of US-06-13-web. Calls Create Goal (EPIC-03) and
Edit Project (EPIC-02), both `DONE`; the edit form's `version` and `409 stale_write` behave as on
Edit Project (ADR-012). Welcome passes the `project` id of its URL to Create First Project; step 1
replaces its history entry with that id before it opens step 2 (D-06-35).
