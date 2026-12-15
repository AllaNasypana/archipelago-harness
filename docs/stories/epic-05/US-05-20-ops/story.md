---
id: US-05-20-ops
epic: EPIC-05
layer: ops
track: manual
title: Verify cross-tab re-reads and the new Contribution actions
risk: normal
depends_on: US-05-19-web
brd_refs: [BR-003, FR-050, NFR-003, NFR-005, NFR-006]
epic_refs: [D-05-06, D-05-16, D-05-17, D-05-18, D-05-19, D-05-28]
version: 2
---

# US-05-20-ops — Verify cross-tab re-reads and the new Contribution actions

**As** the owner **I want** the re-reads, the hold rule and the new row actions checked in real
browsers and on real devices **so that** what `jsdom` cannot see is proven before the epic
review.

- **AC-1** Given two tabs of one browser and two windows side by side, in each of Chrome,
  Firefox and Safari, when a change is saved in one, then the other shows it on return to its
  tab and, while visible, within the poll interval; every row is recorded per pair with what was
  seen. The two-browser and two-device pairs are recorded `n/a` (BR-003: one active session per
  user), and one row records that after a sign-in in a second browser the first shows no
  redirect and no toast until the user acts. _(D-05-18, D-05-28; BR-003)_
- **AC-2** Given a dirty Edit Goal or Edit Project page, an open form dialog and an open
  confirmation, when the other window saves a change, then nothing typed is lost and the refresh
  runs once after the form is saved or left or the dialog closes; a clean Edit page shows the
  fresh values. _(D-05-19; FR-050)_
- **AC-3** Given Goal Details and the Contributions List, then Edit and Delete in the
  Contributions section work by keyboard and at 320 px, and the rows of a Completed Goal, a
  finalized week and an archived Goal or Project have no actions and show their reason on both
  pages. _(D-05-16; D-05-17; NFR-005, NFR-006)_
- **AC-4** Every manual check the api and web stories US-05-13…19 deferred is run here and
  recorded with its evidence in `docs/runbooks/`. _(D-05-06)_

Notes: area `docs/runbooks/` (the keyboard runbook and a new section, or a runbook of its own, for
the cross-tab rows; chosen at SPECIFICATION). `track: manual`: no PLANNING, no TEST_FIRST; the
human runs the pass and reports one observation per group of rows (stage contract → Manual
checks). US-05-12-ops is DONE, so the new stories need a pass of their own (US-04-26-ops,
US-05-10-ops precedent). Browsers: Chrome, Firefox, Safari (NFR-005).
