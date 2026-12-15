---
id: US-05-10-ops
epic: EPIC-05
layer: ops
track: manual
title: Re-run the keyboard rows of the Progress slider
risk: normal
depends_on: US-05-09-web
brd_refs: [NFR-005, NFR-006, NFR-007]
epic_refs: [PRG-AC-04, D-05-06, D-05-12, D-05-13]
version: 2
---

# US-05-10-ops — Re-run the keyboard rows of the Progress slider

**As** the owner **I want** the slider rows of the Progress pass re-run in real browsers after
US-05-09-web **so that** defect D-2 is closed and the one slider look is confirmed where `jsdom`
cannot see.

- **AC-1** Given `docs/runbooks/keyboard-verification.md`, then the PR rows that the slider change
  touches (at least PR-8, PR-9, PR-10, PR-11, PR-17, PR-19 and PR-23) expect the focus ring on the
  slider and the D-05-13 look, PR-10 and PR-11 also expect that the form does not shift when the
  same-value hint appears or goes (fix `c0bbf48`), and a new row compares the slider in its
  default, focused and disabled states across Chrome, Firefox and Safari; every deferred check of
  US-05-09-web is one of these rows. _(NFR-005, NFR-007; D-05-12, D-05-13)_
- **AC-2** Given those rows, then the owner runs them in Chrome, Firefox and Safari with the Tab
  switch on, and PR-8 and PR-9 in default Safari; `implementation.md` records the results by
  exception, in words, under a "Re-run (US-05-10-ops)" heading, and names the rows that keep their
  US-05-07-ops results. _(NFR-005; `infra/AGENTS.md` → Recorded pass)_
- **AC-3** Given the dialog at 320 px in `en` and `uk` (PR-23), then the restyled slider causes no
  horizontal page scroll, and the same-value hint fits its reserved room and covers neither the
  Note nor any control. _(NFR-006)_
- **AC-4** Given a defect found, then it is recorded as `not met` with its layer and becomes a
  story by a backlog amend, not fixed here; a Firefox Ctrl+Enter miss stays F-6 (D-03-47).
  _(`infra/AGENTS.md` → Manual verification)_

Notes: ops area: the keyboard runbook and a recorded pass, as US-04-26-ops (D-05-06 precedent,
placement D-05-12). Last story of the epic, after US-05-09-web; it changes no app code. Data:
G-Progress and the rows' own save-back (US-05-07-ops, runbook §3); no new Goal is needed.
