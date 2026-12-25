---
id: US-07-01-ops
epic: EPIC-07
layer: ops
track: manual
title: Verify the Dashboard by keyboard in real Safari and at 320 px
risk: normal
depends_on: US-07-08-web
brd_refs: [NFR-005, NFR-006, BR-032]
epic_refs: [D-07-01, D65]
version: 2
---

# US-07-01-ops — Verify the Dashboard by keyboard in real Safari and at 320 px

**As** the owner **I want** the Dashboard checked in a real browser **so that** the epic meets
NFR-005 and NFR-006 where automated checks cannot see.

- **AC-1** Given `docs/runbooks/keyboard-verification.md`, then it has a group for the Dashboard
  with rows for the period pills with browser Back, the version pills, the rounding info, the
  links of the comparison, Focus Goals and insights, the actions of the empty states, the Updated
  notice, and Add Contribution opened from the Dashboard with the focus after closing. Every check
  this epic's stories deferred is one of its rows. The Updated notice row has one VoiceOver step.
  _(NFR-005)_
- **AC-2** Given the runbook, then 320 px rows in `en` and `uk` cover the Dashboard with a plan of
  seven Goals and long names, two empty states (the Empty Dashboard with an eligible Goal; the
  state that names one Project, with a long name) and the Previous Week; expected: every figure is
  readable and the page has no horizontal scroll. _(NFR-006; BR-032)_
- **AC-3** Given the pass, then the owner runs in real Safari the new rows and the existing rows
  CA-1, CA-7 to CA-10, CL-10, OB-9 and OB-10, in two parts: every row but the Previous Week rows
  while the week of the seven-Goal plan is current, the Previous Week rows once that week is the
  previous one; `implementation.md` records the results by exception (`infra/AGENTS.md` → Recorded
  pass), and every `not met` becomes a web story. _(NFR-005; D65)_
- **AC-4** Given the runbook, then its preparation rows make the data through the application
  only. _(`infra/AGENTS.md` → Manual verification)_

Notes: ops area: a verification pass; it changes no app code. Last story of the epic. Chromium,
Firefox and WebKit are covered by the browser checks each web story writes (ADR-021). A finalized
week cannot be made through the application before EPIC-08, so its look is not in this pass
(D-07-02).
