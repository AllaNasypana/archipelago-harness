---
id: US-06-16-ops
epic: EPIC-06
layer: ops
track: manual
title: Verify Weekly Focus and the onboarding wizard by keyboard and at 320 px
risk: normal
depends_on: US-06-15-web
brd_refs: [NFR-005, NFR-006, FR-050, FR-051, BR-032]
epic_refs: [D-06-01]
version: 1
---

# US-06-16-ops — Verify Weekly Focus and the onboarding wizard by keyboard and at 320 px

**As** the owner **I want** Weekly Focus and the onboarding wizard checked in real browsers
**so that** the epic meets NFR-005 and NFR-006 where `jsdom` cannot see.

- **AC-1** Given `docs/runbooks/keyboard-verification.md`, then it has a group for Weekly Focus
  with rows for the week control and its calendar, the tabs, the plan form (Select, Planned
  fields, Enter and Ctrl/Cmd+Enter, Remove, Confirm and Save while blocked), reordering from the
  keyboard with its announcements, Edit, Save and the conflict, Carry Forward, the History
  disclosure, the Comparison pills and Tooltip, and Unsaved Changes on a week switch and a tab
  change; every deferred check of this epic's web stories is one of its rows. _(NFR-005; FR-050,
  FR-051)_
- **AC-2** Given the runbook, then it has a group for the onboarding wizard: Welcome to step 3,
  Back to a saved step, Skip Setup, Unsaved Changes and the focus after each step. _(NFR-005;
  FR-050)_
- **AC-3** Given the runbook, then 320 px rows, each in `en` and `uk`, cover the plan form with
  five Goals, the Comparison with Unplanned Attention, an open History snapshot and each wizard
  step; expected: no horizontal page scroll. _(NFR-006; BR-032)_
- **AC-4** Given the pass, then the owner runs the new rows in Chrome, Firefox and Safari and the
  smoke rows in Safari-default; `implementation.md` records the results by exception
  (`infra/AGENTS.md` → Recorded pass); every `not met` becomes a web story. _(NFR-005)_
- **AC-5** Given the runbook, then its preparation rows make the data through the application
  only (a fresh registration for the wizard, Goals and plans for the weeks, Contributions for the
  Comparison). _(`infra/AGENTS.md` → Manual verification)_

Notes: ops area: a verification pass; it changes no app code. Last story of the epic, after every
web story (D-06-01). ADR-021 (Proposed) is not applied.
