---
id: US-06-24-ops
epic: EPIC-06
layer: ops
track: manual
title: Correct the archived-parent rows of the keyboard runbook
risk: normal
depends_on: US-06-23-web
brd_refs: [BR-009, BR-011, NFR-005]
epic_refs: [EPIC-04 CON-AC-27, EPIC-03 GOAL-AC-35, D-06-29]
version: 1
---

# US-06-24-ops — Correct the archived-parent rows of the keyboard runbook

**As** the owner **I want** the runbook rows that archive Project Gamma to expect its Goals to be
archived with it **so that** later passes check the delivered rule, not the old one.

- **AC-1** Given `docs/runbooks/keyboard-verification.md`, then P-7 and the preparation notes
  expect G-Gamma archived together with Gamma and G-Both archived on its own before it; the data
  are still made through the application only. _(BR-009 D43; `infra/AGENTS.md` → Manual
  verification)_
- **AC-2** Given P-9 and CL-8, then they expect Restore Project Gamma to bring G-Gamma back and to
  leave G-Both archived until Restore Goal; P-9's archive in its stated order gives P-7's state
  again. _(BR-011 D43; CON-AC-27; GOAL-AC-35)_
- **AC-3** Given GD-10, CL-13, CG-3, CG-7, CG-8 and every other row that uses G-Gamma, then their
  expected results follow D43: the banner of US-06-23-web, and G-Gamma's Contributions rows read
  "Goal and project archived" with Restore Project. _(README → EPIC-03 → Archived parent, EPIC-04 →
  Restricted rows)_
- **AC-4** Given the pass, then the owner runs the changed rows in the browsers the runbook names
  for them; `implementation.md` records the results by exception (`infra/AGENTS.md` → Recorded
  pass); every `not met` becomes a web story. _(NFR-005)_

Notes: ops area: the runbook; no app code. The rows were written for EPIC-03 to EPIC-05 when a Goal
could stay unarchived under an archived Project, which D43 rules out (US-06-22-api migrates such
Goals). A second recorded pass in this epic, before US-06-16-ops (Open questions); the new web
stories' own deferred rows go to US-06-16-ops.
