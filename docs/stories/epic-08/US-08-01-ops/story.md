---
id: US-08-01-ops
epic: EPIC-08
layer: ops
track: manual
title: Verify Reflection by keyboard in real Safari and at 320 px
risk: normal
depends_on: US-08-15-web
brd_refs: [BR-032, NFR-005, NFR-006]
epic_refs: [WR-AC-06, WR-AC-39, WR-AC-40, D-08-01, D-08-04, D-08-18, D-08-20, D-08-21, D-08-22, D65]
version: 2
---

# US-08-01-ops — Verify Reflection by keyboard in real Safari and at 320 px

**As** the owner **I want** Reflection checked in a real browser **so that** the epic meets NFR-005
and NFR-006 where automated checks cannot see.

- **AC-1** Given `docs/runbooks/keyboard-verification.md`, then it has a group for Reflection with
  rows for the overview and Load more, the version pills, the chart, the grid and its filter, the
  Goal progress view, writing, a failed save, both conflicts, a failed finalization with Retry
  Finalization, the dialog with the focus before and after it, and the finalized page; every check
  this epic's stories handed over is one of its rows. The rows of autosave, of the chart and of the
  finalization conflict have one VoiceOver step each. A week link, a day of the chart, a chip and
  the dialog are smoke rows in Safari-default; in the dialog plain Tab and Option+Tab are recorded
  apart. _(NFR-005; D-08-20)_
- **AC-2** Given the runbook, then 320 px rows in `en` and `uk` cover the overview, a pending week
  in its three views with a card of a day open, answers at the limit and the open dialog, and a
  finalized week in its three views with its answers; the week has at least 12 Goals with recorded
  time, long and repeated names among them; expected: everything is readable and usable and the page
  has no horizontal scroll. _(NFR-006; BR-032; D-08-22)_
- **AC-3** Given a pending week, then the owner opens its review from the Dashboard and from Weekly
  Focus and finalizes it, and it reads as Finalized on the Dashboard, in Weekly Focus, in
  Contributions and in Progress History. _(WR-AC-06, 39, 40)_
- **AC-4** Given the pass, then the owner runs the new rows and the existing rows this epic changed
  (DB-21, DB-22, DB-3, W-6, W-24 and DB-7 (1) with its Log out step) in real Safari;
  `implementation.md` records the results by exception (`infra/AGENTS.md` → Recorded pass), names
  the changed rows that were not re-run with the reason, and every `not met` becomes a web story.
  _(NFR-005; D65; D-08-21)_

Notes:

- Ops area: a verification pass; it changes no app code. Last story of the epic. Chromium, Firefox
  and WebKit are covered by the browser checks each web story writes (ADR-021).
- Data: made through the application, then moved into the past with the command of US-00-41-api on
  the local database, run by the owner (D-08-04); the earlier pass used the application only
  (US-07-01-ops AC-4). The finalized week is made with Finalize Week.
- Accounts: one new account for every Reflection row and AC-3; the Safari account of US-07-01-ops
  only for DB-21, DB-22 and DB-3, its week Dec 21 – 27 not finalized; after Sunday 2027-01-03 those
  rows run on the new account.
