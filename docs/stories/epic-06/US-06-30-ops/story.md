---
id: US-06-30-ops
epic: EPIC-06
layer: ops
track: manual
title: Re-run the plan form rows at 320 px after the row was stacked
risk: normal
depends_on: US-06-16-ops
brd_refs: [NFR-005, NFR-006, BR-032]
epic_refs: [D-06-01, D-06-38, D-06-41, EPIC_REVIEW F8]
version: 2
---

# US-06-30-ops — Re-run the plan form rows at 320 px after the row was stacked

**As** the owner **I want** the 320 px rows of the plan form re-run in real browsers **so that** the
recorded results describe the form as it is after commit `67e1b35`.

- **AC-1** Given `docs/runbooks/keyboard-verification.md`, then W-25, W-26, W-27 and OB-8 (step 3)
  state the stacked row at 320 px (handle, Goal and Remove on the first line, the Planned field with
  its label under the Goal), expect Remove fully visible and reached by Tab wherever the form has a
  row, and expect the Tab order handle, Planned, Remove inside a row (D-06-41); a "Re-run
  (US-06-30-ops)" table names the rows and columns. _(design README → Plan form;
  `infra/AGENTS.md` → Manual verification)_
- **AC-2** Given those rows, then the owner runs them in Chrome, Firefox and Safari ("Press Tab to
  highlight each item on a webpage" on), at 320 px in `en` and `uk`, W-25 also at 640 px: no
  horizontal page scroll, nothing of a row cut off, every enabled control reached by Tab with its
  ring. Disabled by design and skipped: handle, field and Remove during the conflict of W-26, the
  handle of a single row (OB-8 step 3). _(NFR-005; NFR-006; BR-032)_
- **AC-3** Given the results, then `implementation.md` records them in words, one observation per
  row, browser and locale, with the browser versions and the build commit (`67e1b35` or later),
  says that they replace the results of these rows from US-06-16-ops (build `881c645`, kept by
  US-06-27-ops), and names the rows that keep theirs. _(`infra/AGENTS.md` → Recorded pass)_
- **AC-4** Given a defect found, then it is recorded as `not met` with its layer and becomes a story
  by a backlog amend, not fixed here. _(`infra/AGENTS.md` → Manual verification)_

Notes:

- **Ops area:** the keyboard runbook and a recorded pass, as US-06-27-ops. No app code changes.
  Last story of the epic.
- **Why:** `67e1b35` changed the plan form below 400 px after the pass had recorded these rows as
  `met`. Its message says Remove was cut off at 320 px with no scroll, so the old results are not
  evidence for the form of today.
- **Expected layout:** design README → Plan form. The four columns at every width in the spec of
  US-06-06-web (C1) were replaced by the owner on 2026-12-21.
- **Data (runbook §3):** P-19 to P-23; the weeks are named by condition, not by date. W-25, W-27: a
  plannable week with no plan (none ever confirmed) whose previous week has a plan to carry. W-26: a
  plannable week with a confirmed plan. The owner checks both before starting. OB-8 step 3 needs a
  new account per browser (P-24).
- **Out of scope:** a run between 400 and 639 px and a VoiceOver check of the stacked row (owner,
  CLARIFICATION Q2).
- **OB-8:** only its step 3 has the plan form; Welcome and steps 1 and 2 keep their results.
- **Not a browser check:** the owner's answer in ADR-021 keeps the pass in real Safari once per epic,
  and delivered pages are not backfilled with Playwright checks.
- **The owner may instead accept the review's probe by a decision** (backlog → Open questions); this
  story is then not built.
