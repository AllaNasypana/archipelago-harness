---
artifact_type: implementation_report
story: US-05-20-ops
layer: ops
version: 3
status: APPROVED
updated_at: 2026-12-15T02:14:11Z
produced_by: ops-implementor
inputs:
  - { path: docs/stories/epic-05/US-05-20-ops/story.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-20-ops/spec.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-19-web/spec.md, version: 2 }
feedback:
  - {
      at: 2026-12-15T02:09:32Z,
      from: HUMAN_INPUT,
      comment: "Owner's chat answers of 2026-12-15; F7 and F10 not answered",
    }
  - { at: 2026-12-15T02:13:30Z, from: REVIEW, key: implementation_issues }
---

# US-05-20-ops — Implementation

## Changes

- `docs/runbooks/cross-tab-reread-verification.md` (new): rules, RR-1 to RR-9, RH-1 to RH-4, clean-up, template (AC-1, AC-2, AC-4).
- `docs/runbooks/keyboard-verification.md`: P-17, P-18, §4, restated CG-1, GD-1, GD-2, GD-4, PR-1, new CG-5 to CG-8, CL-14, Re-run table, §6 (AC-3, AC-4, AC-5).

## Deviations from the plan

None (track `manual`). Spec Open points F7, F10: not answered; left for the gate.

## Green run

- `pnpm exec prettier --check docs/runbooks/cross-tab-reread-verification.md docs/runbooks/keyboard-verification.md`: exit 0 (after the F1, F2 fixes).
- Row greps: 13 RR/RH rows, 7 CG-5 to CG-8, CL-14, P-17, P-18 rows. `node scripts/pattern-check.mjs --gate`: nothing found, exit 0.
- Sweep of both runbooks: every table row has its header's cell count; no line of the cross-tab runbook has an odd number of backticks; a count of "Cmd+" followed by a backtick in it: 0.

## Check repairs

None.

## Manual checks

Owner attestation, 2026-12-15, chat (Ukrainian), as stated. `owner-confirmed` = "так" / "як в очікуванні" to the runbook's expected text, no separate observation. Localhost, dev mode.

**Header:** 2026-12-15; role `owner`; build `7d58358`; Chrome 158.0.8127.108, Firefox 161.0.1, Safari 27.2 (owner: "версії браузерів не змінилися"; numbers from US-05-12-ops); dev-tools Tab stop: not stated.

**Setup:** done. P-17: W4 = 2026-10-26 to 2026-11-01, W5 = 2026-10-19 to 2026-10-25; G-Done Completed, 100%, one entry. Delta created by the owner (P2, no Goals); G-Active in Alpha. P-18: the owner ran the SQL, "UPDATE 1"; G-Rows has Oct 28 (Edit, Delete) and Oct 20 "Rows-final", 1 min, Finalized, no actions; W4 entry edited to 23 h 59 min, total 24 h. G-Full, G-Archived, Gamma, G-Gamma, G-Both, G-Progress: "всі обєкти є".

**Cross-tab, Chrome, `met`** (ms are Network request durations):

- RR-1 T: Goal Details 48, Goals List 62, Edit Project 58, Edit Goal 52 ms, as expected, no spinner or toast. W: each page under 1 s, no spinner or toast.
- RR-2 W: A shows Delta-RR under 1 s, no reload; B 0 `_rsc` after landing on Details.
- RR-3: new name, restored (W: no document request). RR-4: caret stays in Description, no message (W: Edit Goal shows the new name; same for Edit Project).
- RR-5: no toast offline, old data; online shows G-Active-RR (T 73 ms, W under 1 s). RR-6 T: no request while hidden, gap about 5 s (400 ms was the Time column). RR-7 W: owner "ні" to requests offline, redirect, toast, change.
- RH-1 to RH-4 as expected: (1) "x" kept, old Name, no redirect or toast, 0 `_rsc`; (2) name in about 800 ms, 1 `_rsc`; (3) current name after Cancel; RH-3 dialog and values held, after Enter new name, focus on Add Contribution, 1 `_rsc`, no toast; RH-4 confirmation open, Cancel kept the entry, focus on Delete, 1 `_rsc`. W: "same as T", `_rsc` 0 and 1.

**Firefox** pairs T and W: "все як у Chrome", RR-6 about 5 s, RR-2 under 1 s, `_rsc` 0 and 1: `met`. **Safari-on:** same words; owner-confirmed RR-2 under 1 s, 0 `_rsc` in B, RR-3 restored: `met`. RR-5, RR-7: `n/a`. **RR-8** (Chrome): `met`, owner-confirmed ("редиректу і toast не було"); no separate observation of Chrome after Cmd+Tab and the link (observation only). Setup remark: signing in as the same user in the other browser ends the first session (BR-003). **RR-9:** `n/a` (BR-003).

**Keyboard** (Chrome; Firefox "все як у Chrome"; Safari-on "все як у Chrome" with the confirmations); Safari-default `n/a`. All `met`:

- CG-1, GD-1: order as expected, ring visible; Enter on View all opens Contributions with Alpha and G-Active.
- CG-5: Date focused on open; Esc returns to that Edit; dirty Esc shows Unsaved Changes, then Edit; Save returns to Edit; no toast. CG-6: Cancel focused; Esc and Cancel return to Delete; after delete row gone, total down 1 min, focus on the title; no toast.
- CG-8: badges as expected (Completed, Finalized, Goal archived, Project archived, both), Edit and Delete only on W4.
- GD-2, GD-4, CL-14, PR-1, PR-17 (Reload Current Progress, then slider, 75), PR-19, PR-20: owner-confirmed; text copied in Chrome and Firefox; Safari-on PR-20 (2), (3) `n/a`.
- CG-7 `en`, `uk`, 320/360/640: no horizontal scroll, Edit and Delete fully visible, 16 px margin at 320 (Chrome: on the orchestrator's reading, no objection); Firefox "скролу немає", Tab did not skip links; Safari-on confirmed.

**GD-1 Overdue part:** `not run` (no past Deadline, BR-008; no Overdue badge seen). **Reopen G-Done:** done; G-Done Active. **Not met:** none ("дефектів немає"). **Kept results:** US-05-12-ops (`0dcdc5a`) and earlier per runbook §1; every other keyboard row.

**Deferred checks mapped (AC-4):** US-05-15-web (1) to (5) to RR-1, RH-1 / RH-4, RR-3, RR-4, RR-5; US-05-16-web to RR-2, RR-9, RH-1, RR-7, RR-8, RR-6; US-05-18-web AC-1, AC-2 to CG-7; US-05-19-web AC-1 to CG-7, CG-5.

## Left for the human

At the gate: F7 and F10.

## Notes for review

- Firefox and Safari-on rest on "все як у Chrome" plus the confirmations; RR-8 on confirmation only.
- RR-1 "seconds to show" holds the Network duration; the owner did not object to "under 1 s".

## Feedback addressed

Review v1 (text fixes; the owner's recorded results above are unchanged, no row re-run, as the review states):

- **F1:** `keyboard-verification.md` CG-1: the old Expected cell deleted; the row has five cells and the restated text (spec AC-5) is its Expected.
- **F2:** `cross-tab-reread-verification.md` Pairs paragraph and RR-4 Steps and Expected: the key is named "Cmd+Backtick" (in Pairs: "the key above Tab"); no bare backtick left, and the `focus` code span on the Pairs line is whole again.
- **F3 to F5** (non-blocking): owner's evidence; left for the gate, nothing recorded beyond the owner's words.
