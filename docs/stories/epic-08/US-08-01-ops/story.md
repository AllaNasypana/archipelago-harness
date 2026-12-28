---
id: US-08-01-ops
epic: EPIC-08
layer: ops
track: manual
title: Verify Reflection by keyboard in real Safari and at 320 px
risk: normal
depends_on: US-08-15-web
brd_refs: [BR-032, NFR-005, NFR-006]
epic_refs: [WR-AC-06, WR-AC-39, WR-AC-40, D-08-01, D-08-04, D65]
version: 1
---

# US-08-01-ops — Verify Reflection by keyboard in real Safari and at 320 px

**As** the owner **I want** Reflection checked in a real browser **so that** the epic meets NFR-005
and NFR-006 where automated checks cannot see.

- **AC-1** Given `docs/runbooks/keyboard-verification.md`, then it has a group for Reflection with
  rows for the overview and Load more, the version pills, the chart, the grid and its filter,
  writing, a failed save, both conflicts, the dialog with the focus before and after it, and the
  finalized page; every check this epic's stories deferred is one of its rows. The rows of autosave
  and of the chart have one VoiceOver step each. _(NFR-005)_
- **AC-2** Given the runbook, then 320 px rows in `en` and `uk` cover the overview and a pending and
  a finalized week with nine Goals, long names and answers at the limit; expected: everything is
  readable and usable and the page has no horizontal scroll. _(NFR-006; BR-032)_
- **AC-3** Given a pending week, then the owner opens its review from the Dashboard and from Weekly
  Focus and finalizes it, and it reads as Finalized on the Dashboard, in Weekly Focus, in
  Contributions and in Progress History. _(WR-AC-06, 39, 40)_
- **AC-4** Given the pass, then the owner runs the new rows and the existing rows this epic changed
  in real Safari; `implementation.md` records the results by exception (`infra/AGENTS.md` → Recorded
  pass), and every `not met` becomes a web story. _(NFR-005; D65)_

Notes:

- Ops area: a verification pass; it changes no app code. Last story of the epic. Chromium, Firefox
  and WebKit are covered by the browser checks each web story writes (ADR-021).
- Data: made through the application, then moved into the past with the command of US-00-41-api on
  the local database, run by the owner (D-08-04); the earlier pass used the application only
  (US-07-01-ops AC-4). The finalized week is made with Finalize Week.
