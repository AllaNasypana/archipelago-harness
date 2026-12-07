---
id: US-03-19-ops
epic: EPIC-03
layer: ops
title: Re-verify the select keys by keyboard in all three browsers
risk: normal
depends_on: US-03-18-web
brd_refs: [NFR-005, FR-051]
epic_refs: [D-03-02, D-03-09, D-03-37, D-03-40]
version: 1
---

# US-03-19-ops — Re-verify the select keys by keyboard in all three browsers

**As** the owner **I want** the keyboard runbook to expect the new select and those rows re-run
**so that** the epic is reviewed with Enter opening every select in Chrome, Firefox and Safari.

- **AC-1** Given `docs/runbooks/keyboard-verification.md`, then GF-7 (Create from the Goals List)
  and GL-4 (Status, Project, Priority filters) expect Enter, Shift+Enter, Alt+Enter and a held
  Enter on a closed select to open its list in Chrome, Firefox and Safari without a submit or a
  filter change, and the Safari exception is removed; an options list not opened on Enter in any
  of the three, a submit, a filter change or a reopen is `not met`, layer `web`.
  _(D-03-37, D-03-40, NFR-005, FR-051)_
- **AC-2** Given GL-5 (Arrow keys on a closed select) and every other row whose expected result
  US-03-18-web changes — at least the rows that focus or Tab through a select (GF-2, GF-3 from the
  Goals List, GF-11, the Goals List Tab order) and the visible focus of a select — then its
  expected result states the new behaviour and the row is re-run.
  _(infra/AGENTS.md → Manual verification; D-03-13)_
- **AC-3** Given the changed rows, then the pass re-runs them in the current Chrome, Firefox and
  Safari on macOS with "Press Tab to highlight each item on a webpage" on, and the smoke rows the
  change touches in default Safari (Option+Tab), recorded as D-03-09 says; every other row keeps
  its US-03-15-ops or US-03-13-ops result, named in the results. _(NFR-005 D39, D-03-09)_
- **AC-4** Given a `not met` result, then it names the defect and the owning layer and becomes a
  web story by a backlog amend; it is not fixed here. _(infra/AGENTS.md → Manual verification)_

Notes: ops area: the shared runbook and a recorded manual verification (D-03-02); web stories
cannot write `docs/runbooks/`, and US-03-15-ops is `DONE`. Runs after US-03-18-web, before
`EPIC_REVIEW`. The rows beyond GF-7, GL-4 and GL-5 are named by backlog-sync under
`infra/AGENTS.md` ("a later pass re-runs every row a fix changed"); the spec lists the final set
once US-03-18-web's CLARIFICATION settles the closed-select keys and focus look. Load More rows
(epic review F8) are not in scope unless the owner adds them (backlog Open questions).
