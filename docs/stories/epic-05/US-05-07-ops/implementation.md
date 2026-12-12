---
artifact_type: implementation_report
story: US-05-07-ops
layer: ops
version: 5
status: APPROVED
updated_at: 2026-12-13T00:10:00Z
produced_by: ops-implementor
inputs:
  - { path: docs/stories/epic-05/US-05-07-ops/story.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-07-ops/spec.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-03-web/spec.md, version: 5 }
feedback:
  - { at: 2026-12-12T21:32:18Z, from: HUMAN_INPUT, comment: owner report in chat, partial }
  - { at: 2026-12-12T22:54:54Z, from: HUMAN_INPUT, comment: owner answers to the seven open items }
  - { at: 2026-12-12T22:59:30Z, from: REVIEW, key: implementation_issues }
  - {
      at: 2026-12-12T23:21:50Z,
      from: HUMAN_INPUT,
      comment: owner answers to NR-1 to NR-11 and open points,
    }
---

# US-05-07-ops — Implementation

## Changes

| File                                     | Change                                                                                                              | AC           |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------- | ------------ |
| `docs/runbooks/keyboard-verification.md` | header, §1, §3 (P-4 without SQL, P-15, P-16, save-back), §4, §5 (GD, CG re-stated, PR-1 to PR-23, Re-run table), §6 | AC-1 to AC-4 |

## Deviations from the plan

None (track `manual`: no plan; the edits follow spec → Scope).

## Green run

`prettier --check` on the runbook: exit 0. `grep -n "^### PR - Progress"`: line 381. 23 PR rows. No `psql` in P-4. `pattern-check.mjs --gate`: exit 0.

## Check repairs

None.

## Manual checks

Header: 2026-12-12 to 2026-12-13; owner; build commit fcaf96c; Chrome 158.0.8127.108, Firefox 161.0.1, Safari 27.2 (owner confirmed these installs and versions); dev-tools Tab stop: none (owner).

| AC         | Result                                                                 |
| ---------- | ---------------------------------------------------------------------- |
| AC-1, AC-2 | met: rows, §4 and §6 lines present (reviewer read the diff)            |
| AC-3       | met; two defects recorded not met: D-2, D-3 (web); no row left not run |
| AC-4       | met: owner confirmed P-4, P-15, P-16 (below)                           |

### Owner attestation

Owner words; "yes" = the runbook's expected text, shown with the question and confirmed. "All three" = Chrome, Firefox, Safari-on.

- P-15: yes (70%, 10 rows, "Showing 10 of 14", Load more). P-4: yes (Active at 100%: Mark as Completed, Edit, Archive, Update Progress, Add contribution; Completed: Reopen Goal, Edit, Archive). P-16: three Goals, G-Empty-Chrome, -Firefox, -Safari, each opened in its browser: Active, 0%, "No progress updates yet" block with a primary Update Progress; uk text "Оновлень прогресу ще немає".
- PR, all three: PR-1 to PR-3, PR-5, PR-10 to PR-12, PR-14 to PR-16 yes. PR-4 yes; focus on the h1, which shows a frame, after the first save. PR-6 yes in Chrome, Firefox and Safari (table name, column headers, date as row header).
- PR-7, PR-18 (`C`): proved by their specs (Re-run table); not run by the owner.
- PR-8, PR-9: Chrome, Firefox yes. Safari-on, Safari-default: no ring on the slider (D-2); ring on Cancel, Save Progress, X.
- PR-13: (3) yes, all three. (1), (2): Chrome, Safari Ctrl+Enter and Cmd+Enter save; Firefox Cmd+Enter saves, Ctrl+Enter does not (D-3).
- PR-14: Safari-default yes (smoke).
- PR-17, all three: focus after the refused save on Reload Current Progress, after Reload on the slider.
- PR-19, all three: one warning, Close only, focus on Close; slider and field disabled; Tab loop X, Note, Close; typing changes nothing; Locked-copy copied: yes; after Close focus on the h1; Restore gives 70%.
- PR-20, Chrome and Firefox, same result: (1), (4) yes, all three. (2) question shown on Back during Reloading, after Stay reloaded, focus on the slider, 75. (3) throttled network, Back during the save: Unsaved Changes question shown; after Stay the dialog is stale with the warning at 76%, focus on Reload Current Progress. Safari-on (2), (3) `n/a` (no throttle, §4).
- PR-21: Chrome, Firefox yes: Cancel closed the dialog without a question, focus on Update Progress; one Back left Goal Details for the previous page. Safari-on `n/a` (§4 Offline).
- PR-22 (320 px, G-Progress, en and uk, all three): all as expected: no horizontal scroll; Update Progress and Load more reachable by Tab; Update Progress full width; Change under Progress, Note under the date; after the last Load more the ring on the date of the first new row.
- PR-23 (320 px, en and uk, all three; default, `abc`, 70 with hint, stale, locked): all five states: no scroll, texts wrap, every control by Tab.
- GD-1 (G-Active): history has rows, no empty block, one Update Progress button. Tab order as expected in all three (Edit, Archive, Project link, Update Progress, history controls, Add Contribution, View all), ring on each. GD-1 is `n/a` in Safari-default (Re-run table).
- GD-2 (G-Full, Active at 100%): Mark as Completed, Edit, Archive, Project link, Update Progress, history controls, Add Contribution; same in all three, ring visible. GD-3: Update Progress absent. GD-4, GD-10, GD-11 yes, all three. GD-12: the sticky header covers no focused control.
- CG-1 (G-Active): expected order in all three, ring on each.
- S-1 to S-4 (database and app running, sign-in opens, Safari Tab switch on and off, fresh window, zoom 100%, no key extension, locale en): done in all three, expected result.
- Open points: 3 (PR-21 n/a in Safari) not contradicted; 4 (longer Alpha lists): confirmed, lists only got longer, no other change seen. Point 2 (X first) not stated apart from PR-9.

Kept results: every other row keeps the 2026-12-11 results of US-04-26-ops and the earlier results §1 names.

### Not met list

| ID  | Row        | Column                    | Page, width                  | Defect                                 | Layer |
| --- | ---------- | ------------------------- | ---------------------------- | -------------------------------------- | ----- |
| D-2 | PR-8, PR-9 | Safari-on, Safari-default | Update Progress dialog, 1280 | no focus ring on the slider            | web   |
| D-3 | PR-13 (1)  | Firefox                   | Update Progress dialog, 1280 | Ctrl+Enter does not save (F-6, FR-051) | web   |

### Not run list

None. NR-1 to NR-11 are closed by the owner answers above.

## Left for the human

- At `HUMAN_ACCEPTANCE`: D-2, D-3 become web stories (backlog amend).
- Owner request, not a runbook row: the Progress control (slider) looks different in each browser; the owner wants one look. A web story at `HUMAN_ACCEPTANCE` if the owner confirms.
- Local dev database only.

## Notes for review

- The runbook diff is large because Prettier realigned the widened tables.
- No runbook change this round; only this report changed.

## Feedback addressed

- NR-1, NR-2 (F1): PR-20 (2), (3) recorded in words for Chrome and Firefox.
- NR-3, NR-4 (F2): PR-22 and PR-23 recorded with the layout facts, all columns and locales.
- NR-5 to NR-7 (F3): G-Active history has rows; GD-1, GD-2, CG-1 orders recorded as expected.
- NR-8 to NR-10 (F6): PR-6, P-16, PR-21 recorded per column.
- NR-11, versions, open point 4: recorded.
