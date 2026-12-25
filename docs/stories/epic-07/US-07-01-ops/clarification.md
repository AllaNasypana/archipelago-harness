---
artifact_type: clarification
story: US-07-01-ops
layer: ops
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-24T00:21:16Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-07/US-07-01-ops/story.md, version: 2 }
---

# US-07-01-ops — Clarification

## Questions

### Q1 [environments] — When the pass runs, around Monday 2026-12-28 (blocking)

- **Status:** answered
- **Question:** When does the pass run? A Previous Week that is not finalized **and has a plan** can
  be shown only from Monday 2026-12-28. Do we split the pass around that Monday?
- **Why it matters:** The US-07-07-web row and AC-2 need that state, and a past week cannot be planned
  (BR-020). Today the previous week is Dec 14 – 20. Nothing recorded shows a plan in it (US-06-16-ops
  W-6 lists it only as not finalized; that row expects "No confirmed plan"). The week Dec 21 – 27 has
  a confirmed plan on the accounts of US-06-30-ops. The epic cannot be accepted before the pass.
- **Recommended:** Reuse the Safari account and split. By Sunday 2026-12-27: save the seven-Goal plan
  in the current week, record time on planned and unplanned Goals, run the current-week rows. From
  Monday 2026-12-28: only the Previous Week rows; nothing else waits (R6). The runbook names the
  weeks by condition, not by date. If the owner finds a plan in Dec 14 – 20, one day is enough. Alternative: only that preparation by
  Sunday and the whole pass from Monday, in one sitting but later.
- **Answer:** "Розділити (рекомендую)"
- **Decision:** The pass is split. By Sunday 2026-12-27 on the Safari account: save the seven-Goal plan in the current week, record time on planned and unplanned Goals, run every row except the Previous Week rows. From Monday 2026-12-28: only the Previous Week rows. The runbook names the weeks by condition, not by date.

### Q2 [verification] — Existing rows changed by this epic (blocking)

- **Status:** answered
- **Question:** Which existing rows count as "changed by this epic" (AC-3)?
- **Why it matters:** the size of the owner's pass and which old results stay valid.
- **Recommended:** ten rows in Safari-on, from `git diff dev...HEAD -- apps/web/src`: CA-1, CA-7 to
  CA-10 and CL-10 (the Add Contribution dialog has a new owner of its open state and closes when the
  page is hidden); W-22 (About rounding and the version choice moved to shared code); W-24, W-28, W-29
  (cell padding of the plan and comparison tables below 640 px). Also OB-9 and OB-10, which now end on
  the real Dashboard, checked on account B of R6. Safari-default re-runs the smoke rows among
  them, CA-1 and CA-7. Not re-run: W-25 to W-27 (one import moved) and the Edit, Delete and Update
  Progress rows (their saves only report to the Updated notice).
- **Answer:** "Вужче"
- **Decision:** Existing rows re-run in Safari-on: CA-1, CA-7 to CA-10, CL-10 (the Add Contribution dialog) and OB-9, OB-10 on account B. Safari-default re-runs the smoke rows among them, CA-1 and CA-7. Not re-run, their recorded results stay: W-22, W-24, W-28, W-29, W-25 to W-27 and the Edit, Delete and Update Progress rows; the results name them.

### Q3 [verification] — Smoke rows in Safari-default (non-blocking)

- **Status:** answered
- **Question:** Which new rows are smoke rows in Safari-default?
- **Why it matters:** the smoke list and its count in runbook §1.
- **Recommended:** four, one per kind of control: a period pill (link), a version pill (button), About
  rounding (button with a Tooltip), Add Contribution opened from the Dashboard (dialog loop and the
  focus after Esc). The list grows from 24 to 28.
- **Answer:** "Чотири (рекомендую)"
- **Decision:** Four new smoke rows in Safari-default: a period pill, a version pill, About rounding, Add Contribution opened from the Dashboard. The smoke list of runbook §1 grows from 24 to 28.

### Q4 [scope] — Empty states at 320 px (non-blocking)

- **Status:** answered
- **Question:** Do the 320 px rows of "an empty state" (AC-2) cover one empty state or all?
- **Why it matters:** the browser checks already measure page scroll for every empty state in both
  languages; a person adds only the judgement that the text is readable.
- **Recommended:** two: the Empty Dashboard with an eligible Goal (two buttons, stacked) and the state
  that names one Project, with a long Project name. The keyboard rows visit the other states at
  1280 px. Account A is unverified, so its first Tab row also names the stops of the
  unverified-email banner, which this epic moved above the title.
- **Answer:** "Два (рекомендую)"
- **Decision:** Two empty states at 320 px in `en` and `uk`: the Empty Dashboard with an eligible Goal, and the state that names one Project, with a long Project name. The other states are visited by the keyboard rows at 1280 px; the first Tab row of account A also names the stops of the unverified-email banner.

### Q5 [manual] — Updated line in VoiceOver (non-blocking)

- **Status:** answered
- **Question:** Is the Updated line also listened to once in VoiceOver?
- **Why it matters:** its announcement (`role="status"`) has never been heard by a person; the
  automated checks prove only the markup. AC-1 asks for the notice row, not for speech.
- **Recommended:** yes, one step of that row in Safari-on, as W-11 does.
- **Answer:** "Так (рекомендую)"
- **Decision:** The Updated row has one VoiceOver step in Safari-on, as W-11 does: the line is heard once.

## Decisions

- C1 (Q1): the pass is split around Monday 2026-12-28: everything but the Previous Week rows by
  Sunday 2026-12-27, the Previous Week rows from Monday. The runbook names weeks by condition.
- C2 (Q2): existing rows re-run: CA-1, CA-7 to CA-10, CL-10, OB-9, OB-10 (Safari-on); CA-1 and CA-7
  (Safari-default). No W row is re-run.
- C3 (Q3): four new smoke rows; the smoke list is 28.
- C4 (Q4): two empty states at 320 px, in both locales.
- C5 (Q5): one VoiceOver step in the Updated row.

## Assumptions

- A1 (Q1): the Safari account of US-06-30-ops still has its confirmed plan for Dec 21 – 27 and its
  Goals WF-1 to WF-7 and G-Search; the preparation rows say what to do when it does not.
- A2 (Q1): `implementation.md` is written after the second part; IMPLEMENTATION asks the owner
  twice (`NEEDS_HUMAN`), once per part.

## Out of scope

- The look of a finalized week (D-07-02; R5).
- Chrome and Firefox columns (R1); the cross-tab runbook (R12).
- Re-running W-22, W-24 to W-29 and the Edit, Delete and Update Progress rows (Q2): their recorded
  results stay.
- Empty states other than the two of Q4 at 320 px.
- Fixing a defect the pass finds: it becomes a web story (R10).

## Needs an ADR

- None.

## Spec checklist

- Files: `docs/runbooks/keyboard-verification.md` only (scope paragraph of §1 for this pass, smoke
  list 24 → 28, preparation rows in §3, the Dashboard group); no app code.
- Dashboard group rows of AC-1, each with steps and where the focus is after each; the Updated row
  with its VoiceOver step (C5).
- 320 px rows in `en` and `uk`: seven-Goal plan with long names, the two empty states of C4, the
  Previous Week; expected figures readable, no page scroll, evidence in words with `scrollWidth`
  and `clientWidth` (R8).
- The deferred rows mapped: the Load error block once per locale at 320 px with how only the api is
  stopped (R4); the Previous Week row of US-07-07-web.
- Preparation through the application only: Safari account (seven-Goal plan by Edit Plan, time on
  planned and unplanned Goals), accounts A and B (R6); which rows belong to part 1 and part 2 (C1),
  by condition.
- Existing rows re-run (C2) and the rows whose results stay, named.
- Environment: build `93270a2` or later on the epic branch, dev mode over HTTPS (R9); Safari-on and
  Safari-default (R1).
- Verification and recording: results by exception in `implementation.md`, a `not met` with its
  layer becomes a web story; rollback is reverting the runbook commit.

## Story changes

Edits to story.md, applied after the confirmation ("так"):

- AC-2 changed to: Given the runbook, then 320 px rows in `en` and `uk` cover the Dashboard with
  a plan of seven Goals and long names, two empty states (the Empty Dashboard with an eligible Goal;
  the state that names one Project, with a long name) and the Previous Week; expected: every figure
  is readable and the page has no horizontal scroll. _(NFR-006; BR-032)_
- AC-3 changed to: Given the pass, then the owner runs in real Safari the new rows and the existing
  rows CA-1, CA-7 to CA-10, CL-10, OB-9 and OB-10, in two parts: every row but the Previous Week
  rows while the week of the seven-Goal plan is current, the Previous Week rows once that week is
  the previous one; `implementation.md` records the results by exception (`infra/AGENTS.md` →
  Recorded pass), and every `not met` becomes a web story. _(NFR-005; D65)_
- AC-1: appended "The Updated notice row has one VoiceOver step."
