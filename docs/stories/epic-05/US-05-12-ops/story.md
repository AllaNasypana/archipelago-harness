---
id: US-05-12-ops
epic: EPIC-05
layer: ops
track: manual
title: Re-run the disabled-slider rows of the Progress pass
risk: normal
depends_on: US-05-11-web
brd_refs: [NFR-005, NFR-006, NFR-007]
epic_refs: [PRG-AC-04, D-05-06, D-05-13, D-05-14, D-05-15]
version: 2
---

# US-05-12-ops — Re-run the disabled-slider rows of the Progress pass

**As** the owner **I want** the rows that showed defects D-4 and D-5 re-run in real browsers after
US-05-11-web **so that** both are closed where `jsdom` cannot see.

- **AC-1** Given `docs/runbooks/keyboard-verification.md`, then PR-17 expects the focus to stay on
  Reload Current Progress while the pointer moves over or presses on the disabled slider, PR-17,
  PR-19 and PR-24 (5), (6) expect the disabled look of D-05-14 with no fill showing through the
  thumb, and every deferred check of US-05-11-web is one of these rows. _(NFR-005, NFR-007;
  D-05-13, D-05-14)_
- **AC-2** Given those rows, then the owner runs them in Chrome, Firefox and Safari with the Tab
  switch on, and repeats PR-9 in default Safari (plain Tab, then Option+Tab) against the §4 text
  of AC-3; PR-23 is not re-run; `implementation.md` records the results by exception, in words,
  under a "Re-run (US-05-12-ops)" heading, and names the rows that keep their earlier results,
  PR-23 among them. _(NFR-005, NFR-006; `infra/AGENTS.md` → Recorded pass)_
- **AC-3** Given the answer to D-05-15, then runbook §4 states what default Safari's plain Tab is
  expected to reach in the Update Progress dialog and which rows prove the slider's focus ring
  there. _(NFR-005 Browsers; D-05-15, epic review F3)_
- **AC-4** Given a defect found, then it is recorded as `not met` with its layer and becomes a
  story by a backlog amend, not fixed here; a Firefox Ctrl+Enter miss stays F-6 (D-03-47).
  _(`infra/AGENTS.md` → Manual verification)_

Notes: ops area: the keyboard runbook and a recorded pass, as US-05-10-ops (US-04-26-ops
precedent, D-05-06). Last story of the epic, after US-05-11-web; it changes no app code. Data:
G-Progress and the rows' own save-back (runbook §3). Name new pass-local defects so they do not
collide with the runbook's group-D row IDs (US-05-10-ops review F8).
