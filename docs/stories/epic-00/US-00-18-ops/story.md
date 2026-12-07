---
id: US-00-18-ops
epic: EPIC-00
layer: ops
title: Verify the EPIC-02 screens and header menus by keyboard
risk: normal
depends_on: US-00-19-web
brd_refs: [NFR-005, FR-045, FR-050, FR-051]
epic_refs: [D-03-01, D-03-02, D-03-09, D-03-10, D-03-11, D-03-12, D-03-13]
version: 5
---

# US-00-18-ops — Verify the EPIC-02 screens and header menus by keyboard

**As** the owner **I want** a recorded keyboard-only pass in the three browsers **so that** I know
the delivered screens work without a mouse before the Goal screens are built on them.

- **AC-1** Given a runbook checklist in `docs/runbooks/` with exact steps, each row marked
  `browser-only` or `covered`, when the owner makes the pass on macOS (dev server over HTTPS) —
  the full checklist in Chrome, Firefox and Safari with "Press Tab to highlight each item on a
  webpage" on, six smoke rows with Option+Tab in default Safari — then `implementation.md` has
  the header (check date, role, exact browser versions, dev-tools Tab stop yes / no), one result
  line with what was observed per checklist group and column, and every `not met` and `not run`
  (reason, who can run it) on its own line; a row that does not apply is `n/a` with the reason
  in the runbook; no whole browser is `not run`. _(NFR-005 D39; D-03-09; infra/AGENTS.md →
  Manual verification)_
- **AC-2** Given both header menus at 320–359 px and from 360 px, then the checks of FR-045
  (focus to the first option, arrows, Home / End, Enter / Space, Escape returns the focus, Tab
  closes) are recorded; after a language switch the focus stays on the language control.
  _(FR-045 D38; D-03-10)_
- **AC-3** Given Create and Edit Project at 1280 px, then the Tab order follows the visual order, Enter
  follows FR-051 and Ctrl/Cmd+Enter submits; the focus is visible on every control: the ring of
  D-03-11 / D-03-12 on buttons, links and the Priority option card, the field border on Name and
  Description; Shift+Tab reverses the order; Cmd+R and Cmd+W on a changed form show the browser's
  own confirmation. _(NFR-005, FR-051, FR-050; D-03-13)_
- **AC-4** Given the Projects List, Project Details, the Archive and Unsaved Changes dialogs and
  the sidebar expanded and collapsed at 1280 px, and the nav drawer at 360 px, then the table,
  dialog and navigation rules of NFR-005 are recorded; the focused control is never hidden
  behind the sticky header; after Archive and Restore what the focused page title shows is
  recorded in words. _(NFR-005; 09a, WCAG 2.4.11; D-03-13)_
- **AC-5** Given a `not met` result, then it names the defect and the layer that owns it; it is
  not fixed in this story and becomes a web story by a backlog amend. _(infra/AGENTS.md)_

Notes: ops area: a recorded manual verification; no app code. The checklist is reused and
extended by US-03-13-ops for the Goal screens (D-03-02). The EPIC-01 auth screens are not in this
pass (EPIC-10). Automated browser tests are not approved (D-03-01, EPIC-11). `depends_on` names
the last foundation web story the pass checks; every earlier one is earlier in the table. The pass is keyboard
only (a layout overflow seen along the way follows the AC-5 path); it runs in `en` with a switch
to УКР and back; error and loading states are out (unit tests, US-00-15-web). No ring on a mouse
click and forced colors are not rows of the pass (D-03-13, EPIC-11).
