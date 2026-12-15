---
artifact_type: clarification
story: US-05-20-ops
layer: ops
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-14T22:38:13Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-05/US-05-20-ops/story.md, version: 2 }
---

# US-05-20-ops — Clarification

## Questions

### Q1 [environments] — Cross-browser and cross-device pairs under BR-003

- **Status:** answered
- **Answer:** "Tabs and windows only (Recommended)" — the option read: run two tabs and two
  side-by-side windows in each of Chrome, Firefox and Safari; record the two-browser and
  two-device pairs as n/a (reason BR-003); add one row observing BR-003: after sign-in on
  browser 2, browser 1 shows no redirect and no toast until the user acts (D-05-28); AC-1 is
  reworded accordingly.
- **Decision:** C1.
- **Question:** AC-1 asks for "two browsers and two devices", but BR-003 allows one active
  session per user and a new login revokes the others; two accounts have two Workspaces
  (ADR-011). How are the cross-browser and cross-device pairs run?
- **Why it matters:** the AC-1 rows, their expected results, and whether a `not met` there would
  be a defect at all.
- **Recommended:** run the same-browser pairs (two tabs; two windows side by side) in each of
  Chrome, Firefox and Safari; record the "two browsers" and "two devices" pairs as `n/a` with the
  reason BR-003; add one row that observes BR-003: sign in on browser 2, and browser 1 shows no
  redirect and no toast until the user acts (D-05-28).

### Q2 [verification] — Data rows for the AC-3 read-only rows

- **Status:** answered
- **Answer:** "Yes, add three P rows (Recommended)" — the option read: new Goal "G-Done" in Alpha
  with one Contribution, taken to 100 and Marked as Completed, Reopened at the end of the pass;
  new Goal "G-Rows" with a "23 h 59 min" entry in an October week and one entry in another past
  week, which you finalize with the existing P-13 SQL on the local database only; the Completed
  check on the Contributions List uses G-Done's row.
- **Decision:** C2.
- **Question:** AC-3 needs read-only rows among the five newest on Goal Details (Completed,
  finalized, archived Goal, archived Project, both archived) and the US-05-18 "23 h 59 min"
  October entry next to a Finalized one; the seeded data lacks the Completed and finalized ones.
  May the spec add P rows for this?
- **Why it matters:** without them the AC-3 Completed and finalized rows on Goal Details are
  `not run`.
- **Recommended:** yes, three P rows: a new Goal "G-Done" in Alpha with one Contribution, taken
  to 100 and Marked as Completed, Reopened at the end of the pass; a new Goal "G-Rows" with one
  "23 h 59 min" entry in an October week and one entry in another past week, finalized by the
  owner with the P-13 SQL on the local database only; the Completed check on the list uses
  G-Done's row.

### Q3 [verification] — Which kept keyboard rows are re-run

- **Status:** answered
- **Answer:** "Changed rows only (Recommended)" — the option read: restate and re-run CG-1, GD-1,
  GD-2, GD-4 and PR-1 in the three full browser columns; re-run PR-17, PR-19 and PR-20; add new
  CG rows for Edit and Delete from the section with their 320 px row; add a CL row for a
  Completed-Goal row (badge, no actions); every other row keeps its result.
- **Decision:** C3.
- **Question:** US-05-18/19-web added Edit and Delete as Tab stops in the Contributions section
  (CG-1, GD-1, GD-2, GD-4, PR-1 texts differ), and the re-reads now run on the return to tab A in
  PR-17, PR-19, PR-20. Which kept rows does this pass re-run?
- **Why it matters:** infra/AGENTS.md re-runs "every row a fix changed"; too few leaves stale
  results, too many lengthens the pass.
- **Recommended:** restate and re-run CG-1, GD-1, GD-2, GD-4 and PR-1 in the three full columns;
  re-run PR-17, PR-19 and PR-20; add new CG rows for Edit and Delete from the section with their
  320 px row; add a CL row for a Completed-Goal row; keep every other row's result.

## Decisions

- C1 (Q1): The re-read pairs are two tabs and two side-by-side windows of one browser, run in
  each of Chrome, Firefox and Safari. The "two browsers" and "two devices" pairs are recorded
  `n/a`, reason BR-003 (one active session per user). One added row observes BR-003: after
  sign-in on browser 2, browser 1 shows no redirect and no toast until the user acts (D-05-28).
- C2 (Q2): The spec adds three P rows. "G-Done": a new Goal in Alpha with one Contribution,
  Update Progress to 100, Mark as Completed; Reopened at the end of the pass. "G-Rows": a new
  Goal with one "23 h 59 min" entry in an October week and one entry in another past week, which
  the owner finalizes with the P-13 SQL on the local database only. The Completed check on the
  Contributions List uses G-Done's row.
- C3 (Q3): Restated and re-run in the three full columns: CG-1, GD-1, GD-2, GD-4, PR-1. Re-run:
  PR-17, PR-19, PR-20. New: CG rows for Edit and Delete from the section (as CE-1, CX-1, CX-2)
  with their 320 px row; a CL row for a Completed-Goal row (badge Completed, no actions). Every
  other row keeps its result.

## Assumptions

- A1: R1–R8 of `context.md` → Answered by the repository stand; the owner was shown them and
  vetoed none.

## Out of scope

- Re-reads across two browsers or two devices of one user (BR-003; rows recorded `n/a`).
- The deferred rows of US-05-02/03/04/06/09/11-web: already run by US-05-07/10/12-ops (R1).
- Stored screenshots or recordings: evidence is words, times in seconds (R2).
- Offline rows in Safari: `n/a` (R6).

## Needs an ADR

- None.

## Spec checklist

- Files: the runbook for the cross-tab rows (own file or a section; R3) and the keyboard runbook
  rows changed and added (C3); the P rows of C2 with their clean-up (Reopen G-Done).
- Environment: local build commit, Chrome, Firefox, Safari versions; the P-13 SQL is local only.
- Verification as the checklist, one row per check with expected result and evidence wording:
  - AC-1: return re-read and 5 s poll per pair (tabs, windows) and browser; the 10 s wait for
    the blind windows (R5); the `n/a` pairs and the BR-003 row (C1); US-05-15-web rows (1), (3),
    (5) and US-05-16-web windows, hidden, offline / session-end rows.
  - AC-2: dirty Edit Goal and Edit Project, open form dialog, open confirmation; refresh once
    after save, leave or close; clean Edit page with the caret kept (D-05-23); the D-05-19 limit
    as an observation (R4).
  - AC-3: Edit and Delete by keyboard and at 320 px on Goal Details; read-only rows (Completed,
    finalized, archived Goal, archived Project, both) with one badge in the D-05-25 order on both
    pages; US-05-18-web and US-05-19-web deferred rows, `en` and `uk`.
  - AC-4: a map from every deferred row of US-05-15, 16, 18, 19 to its runbook row.
- Results format and defect routing (R7); which rows are `n/a` and why (C1, R6).
- Rollback: the runbook edits are documentation; data clean-up of the P rows.

## Story changes

Edits to story.md, applied after confirmation (applied, story.md v2):

- AC-1 changed to: Given two tabs of one browser and two windows side by side, in each of
  Chrome, Firefox and Safari, when a change is saved in one, then the other shows it on return to
  its tab and, while visible, within the poll interval; every row is recorded per pair with what
  was seen. The two-browser and two-device pairs are recorded `n/a` (BR-003: one active session
  per user), and one row records that after a sign-in in a second browser the first shows no
  redirect and no toast until the user acts. _(D-05-18, D-05-28; BR-003)_
- `brd_refs`: add BR-003. `epic_refs`: add D-05-28.
