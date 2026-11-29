---
id: US-03-13-ops
epic: EPIC-03
layer: ops
title: Verify the Goal screens by keyboard
risk: normal
depends_on: US-03-12-web
brd_refs: [NFR-005, FR-051]
epic_refs: [D-03-01, D-03-02]
version: 1
---

# US-03-13-ops — Verify the Goal screens by keyboard

**As** the owner **I want** the keyboard-only pass extended to the Goal screens **so that** the
epic is reviewed with them checked in all three browsers.

- **AC-1** Given the checklist of US-00-18-ops, then it gains the Goal screens and the pass is made
  in the current Chrome, Firefox and Safari on macOS (versions recorded), Safari with "Press Tab
  to highlight each item on a webpage" off and on; every step has `met` / `not met` / `not run`
  with evidence. _(NFR-005 D39)_
- **AC-2** Given Create Goal (also from a Project) and Edit Goal, then the Tab order, Enter
  (FR-051) and Ctrl/Cmd+Enter are recorded. _(FR-051, NFR-005)_
- **AC-3** Given the Goals List with its filters, Goal Details, the Archive and Mark as Completed
  dialogs, Restore and Reopen, and the Goals section of Project Details, then the table, dialog
  and focus rules of NFR-005 are recorded. _(NFR-005)_
- **AC-4** Given a `not met` result, then it names the defect and the owning layer and becomes a
  web story by a backlog amend; it is not fixed here. _(infra/AGENTS.md → Manual verification)_

Notes: ops area: a recorded manual verification (D-03-02); last story of the epic, before
`EPIC_REVIEW`. Goal states at 100% need a Goal seeded at 100% (backlog → Open questions).
