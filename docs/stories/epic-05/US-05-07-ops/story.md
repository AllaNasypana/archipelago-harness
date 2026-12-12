---
id: US-05-07-ops
epic: EPIC-05
layer: ops
track: manual
title: Verify the Progress screens by keyboard
risk: normal
depends_on: US-05-03-web
brd_refs: [NFR-005, NFR-006, FR-050, FR-051]
epic_refs: [PRG-AC-03, PRG-AC-04, PRG-AC-20, D-05-06]
version: 1
---

# US-05-07-ops — Verify the Progress screens by keyboard

**As** the owner **I want** the Progress screens checked by keyboard in real browsers **so that**
the epic meets NFR-005 and NFR-006 where `jsdom` cannot see.

- **AC-1** Given `docs/runbooks/keyboard-verification.md`, then it has a Progress group with rows
  for Goal Details (Update Progress, Mark as Completed at 100%, the history table, Load more and
  its focus) and the Update Progress dialog (first focus, slider arrows and Home/End, numeric
  field, Enter moving on, Ctrl/Cmd+Enter, Esc and Unsaved Changes, Cancel, the focus back on the
  button, Reload Current Progress, Close); each row states the expected result. _(NFR-005;
  FR-050, FR-051; D-05-06)_
- **AC-2** Given the runbook, then it has 320 px rows for Goal Details with the history and for the
  dialog, in `en` and `uk`: no horizontal page scroll. _(NFR-006)_
- **AC-3** Given the pass, then the owner runs the new rows in Chrome, Firefox and Safari and
  `implementation.md` records the results by exception (`infra/AGENTS.md` → Recorded pass); every
  `not met` becomes a web story. _(NFR-005; `infra/AGENTS.md` → Manual verification)_

Notes: ops area: a verification pass; it changes no app code. Last story of the epic, after every
web story (D-05-06, D-04-11 precedent). ADR-021 (Proposed) would replace part of it with browser
checks only once accepted and delivered.
