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
version: 2
---

# US-05-07-ops — Verify the Progress screens by keyboard

**As** the owner **I want** the Progress screens checked by keyboard in real browsers **so that**
the epic meets NFR-005 and NFR-006 where `jsdom` cannot see.

- **AC-1** Given `docs/runbooks/keyboard-verification.md`, then it has a group `PR - Progress` with
  rows for Goal Details (Update Progress, Mark as Completed at 100%, the history table, Load more
  and its focus, the empty history with its two Update Progress stops) and the Update Progress
  dialog (first focus, slider arrows and Home/End, numeric field, Enter moving on, Ctrl/Cmd+Enter,
  Esc and Unsaved Changes, Cancel, the focus back on the button or the page title, the stale state
  with Reload Current Progress, the locked state with Close, browser Back in those states); each
  row states the expected result, and every deferred check of US-05-02-web, US-05-03-web,
  US-05-04-web and US-05-06-web is one of these rows. _(NFR-005; FR-050, FR-051; D-05-06)_
- **AC-2** Given the runbook, then it has two 320 px rows, each run in `en` and `uk`: Goal Details
  with more than 10 Events, and the dialog in its default, invalid, opening-value, stale and locked
  states; expected: no horizontal page scroll. _(NFR-006)_
- **AC-3** Given the pass, then the owner runs the new rows and the re-stated rows GD-1 to GD-4,
  GD-10 to GD-12 and CG-1 in Chrome, Firefox and Safari, and the three new smoke rows in
  Safari-default; `implementation.md` records the results by exception, in words and without
  screenshots (`infra/AGENTS.md` → Recorded pass); every `not met` becomes a web story. _(NFR-005;
  `infra/AGENTS.md` → Manual verification)_
- **AC-4** Given the runbook, then its preparation rows make the Progress data through the
  application only (Goal "G-Progress" with more than 10 Events, one fresh empty Goal per column),
  and a row that changes a Goal's progress saves the starting value back. _(D-05-09, D-05-11)_

Notes: ops area: a verification pass; it changes no app code. Last story of the epic, after every
web story (D-05-06, D-04-11 precedent). ADR-021 (Proposed) would replace part of it with browser
checks only once accepted and delivered.
