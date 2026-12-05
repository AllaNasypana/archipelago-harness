---
id: US-03-15-ops
epic: EPIC-03
layer: ops
title: Re-verify the locked Project and the select keys by keyboard
risk: normal
depends_on: US-00-21-web
brd_refs: [NFR-005, FR-051]
epic_refs: [D-03-02, D-03-09, D-03-36, D-03-37]
version: 1
---

# US-03-15-ops — Re-verify the locked Project and the select keys by keyboard

**As** the owner **I want** the keyboard runbook to expect the locked Project and Enter on a
select, and those rows re-run **so that** the epic is reviewed with both fixes checked in all
three browsers.

- **AC-1** Given `docs/runbooks/keyboard-verification.md`, then GF-1 expects, from a Project, the
  Project as text with no Tab stop; GP-2 expects Create Goal opened with Delta locked as text;
  GF-7 expects Enter on the closed Project select to open its list and not submit the form, a
  submit being `not met`, layer `web`. _(D-03-36, D-03-37, NFR-005)_
- **AC-2** Given every other row whose expected result the two delivered stories change — at
  least GF-2 (no Project select from a Project), GF-3 (from a Project, Enter in Name moves to
  Priority), GF-7's scope (the from-Project run is `n/a`), GF-11 (the reverse of GF-1) and GL-4
  (Enter on a closed filter select opens its list, nothing changes) — then its expected result is
  updated and the row is re-run. _(infra/AGENTS.md → Manual verification; D-03-36, D-03-37)_
- **AC-3** Given the changed rows, then the pass re-runs them in the current Chrome, Firefox and
  Safari on macOS with "Press Tab to highlight each item on a webpage" on, and GF-1 in default
  Safari (smoke row, Option+Tab), recorded as D-03-09 says; every other row keeps its US-03-13-ops
  result, named in the results. _(NFR-005 D39, D-03-09)_
- **AC-4** Given a `not met` result, then it names the defect and the owning layer and becomes a
  web story by a backlog amend; it is not fixed here. _(infra/AGENTS.md → Manual verification)_

Notes: ops area: the shared runbook and a recorded manual verification (D-03-02); web stories
cannot write `docs/runbooks/`, and US-03-13-ops is `DONE`. Runs after US-03-14-web and
US-00-21-web (`depends_on` names the later; the backlog order carries the other), before
`EPIC_REVIEW`. The rows beyond GF-1, GP-2 and GF-7 (AC-2) are added by backlog-sync under
`infra/AGENTS.md` ("a later pass re-runs every row a fix changed"); the human confirms them at
HUMAN_BACKLOG_APPROVAL. If US-00-21-web ends with a non-native listbox, rows such as GF-2 and
GL-5 change too and join AC-2.
