---
id: US-00-18-ops
epic: EPIC-00
layer: ops
title: Verify the EPIC-02 screens and header menus by keyboard
risk: normal
depends_on: US-00-16-web
brd_refs: [NFR-005, FR-045, FR-051]
epic_refs: [D-03-01, D-03-02]
version: 1
---

# US-00-18-ops — Verify the EPIC-02 screens and header menus by keyboard

**As** the owner **I want** a recorded keyboard-only pass in the three browsers **so that** I know
the delivered screens work without a mouse before the Goal screens are built on them.

- **AC-1** Given a runbook checklist `docs/runbooks/` with exact steps, when the pass is made in
  the current Chrome, Firefox and Safari on macOS (versions recorded), with Safari's "Press Tab
  to highlight each item on a webpage" both off and on, then every step has a result `met` /
  `not met` / `not run` with its evidence. _(NFR-005 D39; infra/AGENTS.md → Manual verification)_
- **AC-2** Given both header menus at 320–359 px and from 360 px, then the checks of FR-045
  (focus to the first option, arrows, Home / End, Enter / Space, Escape returns the focus, Tab
  closes) are recorded. _(FR-045 D38)_
- **AC-3** Given Create and Edit Project, then the Tab order follows the visual order, Enter
  follows FR-051 and Ctrl/Cmd+Enter submits; the focus is visible on every control. _(NFR-005,
  FR-051)_
- **AC-4** Given the Projects List, Project Details, the Archive and Unsaved Changes dialogs and
  the sidebar, then the table, dialog and navigation rules of NFR-005 are recorded. _(NFR-005)_
- **AC-5** Given a `not met` result, then it names the defect and the layer that owns it; it is
  not fixed in this story and becomes a web story by a backlog amend. _(infra/AGENTS.md)_

Notes: ops area: a recorded manual verification; no app code. The checklist is reused and
extended by US-03-13-ops for the Goal screens (D-03-02). The EPIC-01 auth screens are not in this
pass (EPIC-10). Automated browser tests are not approved (D-03-01, EPIC-11). `depends_on` names
the last foundation web story the pass checks; every earlier one is earlier in the table.
