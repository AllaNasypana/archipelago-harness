---
id: US-08-11-api
epic: EPIC-08
layer: api
title: Prove that a finalized week refuses every change
risk: normal
depends_on: US-08-10-api
brd_refs: [BR-015, BR-017, BR-020, BR-029, NFR-003]
epic_refs:
  [
    WR-AC-34,
    WR-AC-35,
    WR-AC-39,
    WR-AC-40,
    EPIC-07 AD-AC-32,
    EPIC-07 AD-AC-34,
    D-04-10,
    D-05-03,
    D-06-02,
    D-07-02,
  ]
version: 1
---

# US-08-11-api — Prove that a finalized week refuses every change

**As** a signed-in user **I want** finalizing to lock the week in every part of the app **so that**
its record can be trusted.

- **AC-1** Given a week finalized through Finalize, when a Contribution is added to it, edited,
  deleted, or moved into or out of it, then each is refused and nothing changes. _(WR-AC-39; BR-015;
  D-04-10)_
- **AC-2** Given the same week, then its Progress Events are unchanged and marked finalized, and a
  progress update in the current week is accepted. _(WR-AC-40; BR-029; D-05-03)_
- **AC-3** Given the same week, then its plan can be neither created nor changed, and every version
  reads as before. _(WR-AC-40; D-06-02)_
- **AC-4** Given the same week as the Previous Week, then the Dashboard reads it as Finalized with
  the same attention as before. _(AD-AC-32, 34; D-07-02)_
- **AC-5** Given the finalized Reflection, then no save, finalize or other request changes its
  answers or its time. _(WR-AC-34, 35)_

Notes:

- Tests across modules, no new endpoint and no new rule, in one e2e file over HTTP (as
  US-06-12-api). Until now these rules were proven on weeks whose `finalized_at` a test had set;
  here the week is finalized through the application.
- `risk: normal`: tests only. A refusal found missing is a defect of a delivered story: `BLOCKED`,
  not fixed here silently.
