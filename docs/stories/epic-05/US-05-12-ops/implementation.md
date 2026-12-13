---
artifact_type: implementation_report
story: US-05-12-ops
layer: ops
version: 2
status: APPROVED
updated_at: 2026-12-13T22:55:38Z
produced_by: ops-implementor
inputs:
  - { path: docs/stories/epic-05/US-05-12-ops/story.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-12-ops/spec.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-11-web/spec.md, version: 1 }
feedback:
  - {
      at: 2026-12-13T22:54:57Z,
      from: HUMAN_INPUT,
      comment: owner answers for the five manual-pass items,
      recorded under Manual checks,
    }
---

# US-05-12-ops — Implementation

## Changes

| File                                     | Change                                                                                                                                                                                                                                             | AC           |
| ---------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------ |
| `docs/runbooks/keyboard-verification.md` | header (D-05-14, D-05-15, story sentence), §1 scope paragraph, §4 Safari bullet (D-05-15), §5 "D-05-14 disabled look" definition, PR-9 Safari-default sentence, PR-17, PR-19, PR-24 (5), (6) restated, "Re-run (US-05-12-ops)" table, §6 paragraph | AC-1 to AC-4 |

## Deviations from the plan

None (track `manual`: no plan; edits follow spec → Scope).

## Green run

`pnpm exec prettier --check docs/runbooks/keyboard-verification.md`: exit 0. `grep -c "^| PR-"`: 24 rows. No app code, schema or workflow file changed.

## Check repairs

None.

## Manual checks

### Re-run (US-05-12-ops)

Owner attestation, 2026-12-13, in chat (Ukrainian), recorded as stated. The owner ran every step in Chrome, Firefox and Safari-on and said behaviour and look were the same in all three, with no differences. `owner-confirmed` = the owner answered "так" / "як очікується" to the expected text.

1. Header: 2026-12-13; role `owner`; Chrome 158.0.8127.108, Firefox 161.0.1, Safari 27.2 (unchanged since US-05-10-ops, taken from it by the owner's instruction); dev-tools Tab stop: none (as US-05-10-ops); build `0dcdc5a` (dev server confirmed running from this branch).
2. PR-17 with PR-24 (5), Chrome, Firefox, Safari-on: `met`.
   - Stale: Enter on Save Progress at 80 does not close the dialog; warning shown, focus on Reload, under the Goal name "Current progress: 70% Outdated". The 75% value and the strike-through were not stated. First Tab loop: Cancel, Save Progress, X, Note.
   - Disabled look at 80: slider solid grey, no strip; % field muted; fill muted orange up to the thumb and light grey after it (owner-confirmed). Cursor over slider and field: not-allowed.
   - Pointer: the first answer to the focus question was ambiguous ("focus follows the mouse", Reload without the frame, Note field shows a frame on hover). Asked again, the owner said the ring stayed on Reload while the pointer was over the slider and field and after it left, and after the presses ("рамка на Reload лишилась"). Recorded as ring stayed; the first answer is quoted here for the reviewer.
   - Second Tab loop: Tab stops on Reload and skips slider and field (owner-confirmed); one Tab from Reload goes to Cancel.
   - After Reload: focus on the slider, ring yes; 75 in slider, field and row under the name, slider orange and active; Note kept; hint shown, slider, field and Note not shifted; Save Progress disabled until the value changes; thumb, field and fill move together on drag; ring after Shift+Tab; save-back to 70 closed the dialog, Goal at 70 (all owner-confirmed).
3. PR-19 with PR-24 (6), Chrome, Firefox, Safari-on: `met`. One warning, focus on Close with the ring, "all as expected"; Tab order as expected; ring on Close stayed after the pointer move and after each of the three presses; cursor over slider and field: not-allowed; second Tab round the same; slider solid grey, no strip, fill orange up to the thumb and grey after it, % field muted. Typing in the Note changed nothing; Cmd+A, Cmd+C pasted `Locked-copy` in Spotlight (copied yes). After Close: dialog closed, Goal shown archived, no Update Progress, focus on the page title; after Restore: Active at 70.
4. Safari-default PR-9 (S-3 off): `met`. Plain Tab reached the % field and the Note and stopped ("саме так"); one more plain Tab left the focus on the Note, the page behind not reached. Option+Tab went round slider, field, Note, Cancel, Save Progress, X as expected; ring on the slider and on the buttons: yes.
5. D-4 and D-5 of US-05-10-ops: both closed in Chrome, Firefox and Safari-on (owner: "обидві вади закриті"), confirmed by items 2 and 3.
6. Not met list (`X-<n>`): empty. Not run list: empty. Differences from the expected text: none reported.
7. Kept results: PR-8 (Safari-default included), PR-9 in the full columns, PR-10, PR-11, PR-23, PR-24 (1) to (4) from US-05-10-ops (2026-12-13, build `c0bbf48`); every other PR row and the GD and CG re-runs from US-05-07-ops (build `fcaf96c`); every other group as runbook §1 names. PR-23 and 320 px were not re-run (spec C1).

## Left for the human

None. Local dev database only; the pass is recorded above.

## Notes for review

The runbook diff is wider than the edits because Prettier realigned the PR tables. Item 2: the owner's first pointer answer conflicted with the later clarified one; the clarified answer is recorded and flagged.
