---
artifact_type: clarification
story: US-08-01-ops
layer: ops
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-28T21:52:42Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-08/US-08-01-ops/story.md, version: 2 }
---

# US-08-01-ops — Clarification

## Questions

### Q1 [environments] — Accounts of the pass

- **Status:** answered
- **Question:** Which accounts does the pass use?
- **Why it matters:** The preparation rows. The Safari account S of US-07-01-ops may hold a finalized week, which the move command refuses, and has too few Goals with time.
- **Recommended:** One new account for every Reflection row and AC-3, made as R4 to R6 of context.md say. S only for DB-21, DB-22 and DB-3: its week Dec 21 – 27 (seven Goals, two plan versions) is the Previous Week until Sunday 2027-01-03 and is not finalized in this pass. After that date they run on the new account.
- **Answer:** "yes"
- **Decision:** One new account for every Reflection row and AC-3; account S only for DB-21, DB-22 and DB-3, its week Dec 21 – 27 not finalized; after Sunday 2027-01-03 those three rows run on the new account.

### Q2 [verification] — Existing rows changed by this epic

- **Status:** answered
- **Question:** Which existing rows count as "changed by this epic" (AC-4)?
- **Why it matters:** The size of the pass and which old results stay valid.
- **Recommended:** Six, in Safari-on. On S: DB-21, DB-22 (Review Week in the header; they also close the two `not run` parts of US-07-01-ops), DB-3 (also in Safari-default, a smoke row). On the new account: W-6 and W-24, past weeks only, and DB-7 (1) with one new step (save, do not open the Dashboard, Log out, sign in by the form: no Updated line; D-08-21). CL-9 is covered by AC-3. Not re-run, named in the results: DB-1, DB-2, DB-4 to DB-6, DB-8, DB-9, W-4, W-22, M-13, OB-1.
- **Answer:** "yes"
- **Decision:** Re-run in Safari-on: DB-21, DB-22, DB-3 (also Safari-default) on S; W-6, W-24 (past weeks only) and DB-7 (1) with the new Log out step on the new account. CL-9 is covered by AC-3. DB-1, DB-2, DB-4 to DB-6, DB-8, DB-9, W-4, W-22, M-13, OB-1 are not re-run and are named in the results with the reason.

### Q3 [verification] — Smoke rows and Option+Tab in the dialog

- **Status:** answered
- **Question:** Which new rows are smoke rows in Safari-default, and how is Option+Tab leaving the dialog judged?
- **Why it matters:** The smoke list (28 now), and a likely `not met` in a shared dialog.
- **Recommended:** Four: a week link, a day of the chart, a chip, the Finalize Week dialog. Plain Tab and Option+Tab are recorded apart. If Option+Tab reaches the page behind, it is `not met` (NFR-005 Dialogs) and becomes one web story for the shared dialog (AC-4); the owner decides whether the epic waits for it.
- **Answer:** "yes"
- **Decision:** Four new smoke rows in Safari-default: a week link, a day of the chart, a chip, the Finalize Week dialog. In the dialog plain Tab and Option+Tab are recorded apart; Option+Tab reaching the page behind is `not met` (NFR-005 Dialogs) and becomes one web story for the shared dialog; the owner decides then whether the epic waits for it.

### Q4 [scope] — Failed finalization with Retry Finalization

- **Status:** answered
- **Question:** Does the pass also show a failed finalization with Retry Finalization? AC-1 names only the conflicts.
- **Why it matters:** D-08-20 gives its focus and names this story; the browser checks fake the failure.
- **Recommended:** Yes, one row. Open the dialog, stop the api, confirm: the page shows its load error with the focus on the title. Start the api, Try again: the banner "The week could not be finalized" and Retry Finalization. Its good Retry can be the finalization of AC-3.
- **Answer:** "yes"
- **Decision:** One row for a failed finalization: dialog open, api stopped, confirm → load error, focus on the title; api started, Try again → banner "The week could not be finalized" with Retry Finalization only. Its good Retry may be the finalization of AC-3.

### Q5 [scope] — States of the week page at 320 px

- **Status:** answered
- **Question:** Which states of the week page run at 320 px?
- **Why it matters:** AC-2 names a pending and a finalized week; the browser checks already measure the scroll of the dialog, both conflicts and the save states.
- **Recommended:** The overview; the pending week in all three views, with a card of a day open, answers at 2,000 characters and the open dialog; the finalized week in all three views with its answers. Conflicts and failures at 1280 px only.
- **Answer:** "yes"
- **Decision:** 320 px, `en` and `uk`: the overview; the pending week in all three views with a card of a day open, answers at 2,000 characters and the open dialog; the finalized week in all three views with its answers. Conflicts and failures at 1280 px only.

### Q6 [manual] — VoiceOver on a refused finalization

- **Status:** answered
- **Question:** Is a banner after a refused finalization also heard once in VoiceOver?
- **Why it matters:** D-08-20 says it is announced and no person has heard it. AC-1 asks for two VoiceOver steps only: autosave and the chart.
- **Recommended:** Yes, one step in the conflict row, as the third VoiceOver step.
- **Answer:** "yes"
- **Decision:** A third VoiceOver step, in the finalization-conflict row: the banner after the refused finalization is heard once and its words are recorded.

## Decisions

- C1 (Q1): one new account for every Reflection row and AC-3; S only for DB-21, DB-22 and DB-3 until Sunday 2027-01-03, its week Dec 21 – 27 not finalized.
- C2 (Q2): re-run DB-21, DB-22, DB-3, W-6, W-24 (past weeks only) and DB-7 (1) with the new Log out step; the other changed rows are named in the results as not re-run, with the reason; CL-9 is covered by AC-3.
- C3 (Q3): four new smoke rows; Option+Tab reaching the page behind the dialog is `not met` and one web story for the shared dialog; the owner decides then whether the epic waits.
- C4 (Q4): one row for a failed finalization with Retry Finalization.
- C5 (Q5): the 320 px states are the overview, the pending week (three views, open card, answers at the limit, open dialog) and the finalized week (three views); conflicts and failures at 1280 px only.
- C6 (Q6): three VoiceOver steps: autosave, the chart, the banner of a refused finalization.
- C7 (R3 of context.md, D-08-22 item 5): the week has at least 12 Goals with recorded time and the group has rows for Goal progress.

## Assumptions

- None.

## Out of scope

- Any change to app code; a `not met` becomes a web story.
- Chrome and Firefox (`n/a`; the browser checks cover them, ADR-021).
- Conflicts and failures at 320 px.
- Opening the review of the SQL-finalized weeks of the old accounts (D-08-18).

## Needs an ADR

- None.

## Spec checklist

What spec.md must cover: the files changed (the runbook only) and each place of it that is extended, as US-07-01-ops did; the rows of the Reflection group with prefix `RF`, each with steps and expected result (stops, where the focus lands, texts by their message keys); the three VoiceOver steps; the 320 px rows per locale with the measure (`scrollWidth` / `clientWidth`); the four new smoke rows and the two recordings in the dialog; the preparation: the new account, the order of data, moves and finalization (R4 to R6), 27 past weeks for Load more, at least 12 Goals with long and repeated names; how the draft conflict, the finalization conflict and the failed finalization are made by hand (R7, R9, R11, C4); the re-run rows and the new step of DB-7 (1); P-13 and P-18 finalizing on the page (R10); the AC-3 hand-over row; the environment (real Safari, Safari-on and Safari-default, dev mode, build `b849a336` or later); the evidence asked of the owner, listed up front; how results are recorded and what a `not met` becomes; rollback (revert the runbook).

## Story changes

Edits to story.md, applied after confirmation:

- AC-1 changed to: **AC-1** Given `docs/runbooks/keyboard-verification.md`, then it has a group for Reflection with rows for the overview and Load more, the version pills, the chart, the grid and its filter, the Goal progress view, writing, a failed save, both conflicts, a failed finalization with Retry Finalization, the dialog with the focus before and after it, and the finalized page; every check this epic's stories handed over is one of its rows. The rows of autosave, of the chart and of the finalization conflict have one VoiceOver step each. A week link, a day of the chart, a chip and the dialog are smoke rows in Safari-default; in the dialog plain Tab and Option+Tab are recorded apart. _(NFR-005; D-08-20)_
- AC-2 changed to: **AC-2** Given the runbook, then 320 px rows in `en` and `uk` cover the overview, a pending week in its three views with a card of a day open, answers at the limit and the open dialog, and a finalized week in its three views with its answers; the week has at least 12 Goals with recorded time, long and repeated names among them; expected: everything is readable and usable and the page has no horizontal scroll. _(NFR-006; BR-032; D-08-22)_
- AC-4 changed to: **AC-4** Given the pass, then the owner runs the new rows and the existing rows this epic changed (DB-21, DB-22, DB-3, W-6, W-24 and DB-7 (1) with its Log out step) in real Safari; `implementation.md` records the results by exception (`infra/AGENTS.md` → Recorded pass), names the changed rows that were not re-run with the reason, and every `not met` becomes a web story. _(NFR-005; D65; D-08-21)_
- Note added: Accounts: one new account for every Reflection row and AC-3; the Safari account of US-07-01-ops only for DB-21, DB-22 and DB-3, its week Dec 21 – 27 not finalized; after Sunday 2027-01-03 those rows run on the new account.
- `epic_refs` gains D-08-18, D-08-20, D-08-21, D-08-22.
