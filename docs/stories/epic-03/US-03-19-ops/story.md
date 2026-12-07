---
id: US-03-19-ops
epic: EPIC-03
layer: ops
title: Re-verify the select keys by keyboard in all three browsers
risk: normal
depends_on: US-03-18-web
brd_refs: [NFR-005, FR-051]
epic_refs: [D-03-02, D-03-09, D-03-37, D-03-40]
version: 2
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
- **AC-2** Given the rows US-03-18-web changes, then GF-1, GF-2, GF-3, GF-11 (Create from the
  Goals List), GL-1, GL-5 and §4 Visible focus state the new behaviour — Arrow keys and Space on a
  closed select open its list and never change the value, the focus is inside the open list, the
  option rows have their highlighted and chosen look — GF-7 and GL-4 also expect that a printable
  key on a closed select changes nothing and that Tab / Shift+Tab on an open list close it and
  move on, and the GL-5 Windows `not run` line is removed; GF-13 and GL-10 keep their results.
  _(infra/AGENTS.md → Manual verification; D-03-13)_
- **AC-3** Given the changed rows, then the pass re-runs GF-1, GF-2, GF-3 (Chrome only), GF-7,
  GF-11, GL-1, GL-4, GL-5, §4 Visible focus and the search-field rows in the current Chrome,
  Firefox and Safari on macOS with "Press Tab to highlight each item on a webpage" on, and the
  GF-1 and GL-1 smoke rows in default Safari (Option+Tab), recorded as D-03-09 says; a Firefox
  Ctrl+Enter miss in GF-7 is recorded under F-6 without a new story; every other row keeps its
  US-03-15-ops or US-03-13-ops result, named in the results. _(NFR-005 D39, D-03-09)_
- **AC-4** Given a `not met` result, then it names the defect and the owning layer and becomes a
  web story by a backlog amend; it is not fixed here. _(infra/AGENTS.md → Manual verification)_
- **AC-5** Given data-prep row P-8 (7 more Active Projects), when the Project select of Create
  Goal and the Project filter are opened, then one new row per page expects the search field:
  typing narrows the list, "No matches", Arrow Down / Up between the field and the options, Enter
  picks the first match, Escape and Tab close without a change, and the field shows the
  `field-focus` border. _(apps/web/docs/patterns/12-tests.md; D-03-46)_

Notes: ops area: the shared runbook and a recorded manual verification (D-03-02); web stories
cannot write `docs/runbooks/`, and US-03-15-ops is `DONE`. Runs after US-03-18-web, before
`EPIC_REVIEW`. The final row set, the search-field rows and the F-6 rule are settled in
`clarification.md` (Q1–Q4). Load More rows (epic review F8) are out of scope (owner,
CLARIFICATION Q5).
