---
artifact_type: implementation_report
story: US-06-30-ops
layer: ops
version: 4
status: APPROVED
updated_at: 2026-12-22T19:10:04Z
produced_by: ops-implementor
inputs:
  - { path: docs/stories/epic-06/US-06-30-ops/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-30-ops/spec.md, version: 3 }
  - { path: docs/stories/epic-06/US-06-16-ops/spec.md, version: 4 }
feedback:
  - { at: 2026-12-22T18:52:39Z, from: HUMAN_INPUT, comment: 'owner answers to the manual pass, cut at 6000 characters' }
  - { at: 2026-12-22T18:59:33Z, from: IMPLEMENTATION, comment: 'the missing tail: W-26 rows, OB-8 step 3, W-27 uk' }
---

# US-06-30-ops — Implementation

## Changes

| File | Change | AC |
| --- | --- | --- |
| `docs/runbooks/keyboard-verification.md` | header, §1 scope, §3 weeks E, O, CP and failure line, §4 "US-06-30-ops rows", W-25 to W-27 restated, OB-8 step 3, "Re-run (US-06-30-ops)" table, §6 item 2 | AC-1 |

## Deviations from the plan

None. Manual track: no `plan.md`, no `tests.md`.

## Green run

`pnpm exec prettier --check` on the runbook, `pnpm format:check`, `node scripts/pattern-check.mjs --gate`: exit 0. `git diff --stat -- apps packages`: empty. `pnpm lint`, `typecheck`, `test`: not run; runbook only.

## Check repairs

None.

## Manual checks

| AC | Check | Result | Date / environment | Evidence |
| --- | --- | --- | --- | --- |
| AC-2 | W-25, W-26, OB-8 step 3 | met | 2026-12-22, `pnpm dev` | P25, P26, P8 |
| AC-2 | W-27 | met | 2026-12-22, `pnpm dev` | P27 |
| AC-3 | header, lines, Replaced, Kept | met | 2026-12-22 | the section below |
| AC-4 | each defect on the Not met list with its layer | met | 2026-12-22 | no defect; `git diff --stat -- apps packages` empty |

## Re-run (US-06-30-ops)

**Header:** check date: 2026-12-22; role: owner; Chrome: 159.0.8154.110 (arm64); Firefox: 162.0.1 (aarch64); Safari: 27.2 (21625.2.8.18.4), "Press Tab" on; build commit: `e403b9e` (offered to the owner, not contradicted); dev-tools Tab stop seen: no (docked bottom left); week CP: C (Dec 21–27, 2026); week E: C+1 (Dec 28 – Jan 3); week O: C+2 (W-25).

### Owner attestation

The owner's Ukrainian words are in `docs/workflow/history.jsonl` (entry `2026-12-22T18:52:39Z`) and in the `HUMAN_INPUT` re-entry of `18:59:33Z`, summarised below. "(c)" marks an owner-confirmed expected text, not an own description. Screenshots: as described by the orchestrator, none committed.

Data: each browser has its own account; C holds a confirmed plan, C+1 a draft, later weeks none; Project-1 (G-Active, G-Search) and Focus (WF-1 to WF-5, WF-7) are Active.

- **P25** (week Jan 4–10, 2027; three browsers, both locales): counter "Goals selected: 7. Only active goals of active projects are listed." / "Обрано цілей: 7. У списку лише активні цілі активних проєктів."; Add a goal reached after the fifth Goal (c); no page scroll; Remove whole in all seven rows, WF-7 wraps (c); Tab order as expected: handle, Planned, Remove per row, Add a goal, Cancel, Confirm Weekly Plan (c); visible focus on each (c). At 640 px: the same four answers, Remove whole (c). Screenshots: 640 px `uk` one line per row with column heads; 320 px `en` rows stacked.
- **P26** (week C, 320 px; three browsers and both locales alike): 4 Goals before editing; in tab A the owner pressed Edit, "added 7 Goals" (so at least seven rows), WF-7 among them, and tabbed the changed form. No page scroll; Remove whole (c); Tab order and visible focus before the conflict as expected (c). Conflict: warning and Reload Current Plan visible (c); no page scroll, Remove buttons visible and inside; the form is not tabbed, Remove disabled. Tab / Shift+Tab: Save Changes, Cancel, Reload Current Plan, History tab, then Reload Current Plan, Cancel, Save Changes, all with visible focus. After Save Changes in tab A the focus is on Save Changes, which is inactive and ignores Enter (recorded, not judged). Reload showed tab B's plan (c).
- **P8** (OB-8 step 3, 320 px, field empty; three browsers and both locales alike; a new, just registered account in a private window in each browser (c)): no page scroll; the row stacked, X whole inside the card (c); the "only goal" hint in place of Add a goal (c); Tab skipped the drag handle (c); Tab order from Skip Setup as expected: Planned, X, Back, Confirm and Finish (c); visible focus on each, actions stacked (c).
- **P27-en** (week C+1, carried draft "Carried forward from Dec 21 – 27, 2026 (v1)"; three browsers alike): no page scroll; Remove whole inside the card in every row; Start from Empty Plan full width (c). Tab from History: Start from Empty Plan, handle, Planned, Remove of each row, the Goal select, Cancel, Confirm Weekly Plan; visible focus everywhere. WF-6 seen with the Archived badge and "No longer active. Remove it or replace it to confirm the plan.". Shift+Tab to Cancel, Enter: no plan, Create Weekly Plan and Carry Forward Last Plan, focus on Create Weekly Plan, Tab goes to Carry Forward Last Plan with visible focus (c), no page scroll. Buttons: stacked, equal width, centred, about two thirds of the card (screenshot, Chrome `en`).
- **P27-uk** (three browsers): same Tab path; no page scroll; every focused element visible (the page scrolls to it); all blocks visible, text readable; after Cancel the same block and buttons (c). Remove whole inside the card in every row, Start from Empty Plan full width, the badge «Архівна» and its line on WF-6 seen (c).

|Row|Browser|Locale|Result|Observed|
|-|-|-|-|-|
|W-25|Chrome|en|met|P25|
|W-25|Chrome|uk|met|P25|
|W-25|Firefox|en|met|P25|
|W-25|Firefox|uk|met|P25|
|W-25|Safari-on|en|met|P25|
|W-25|Safari-on|uk|met|P25|
|W-26|Chrome|en|met|P26|
|W-26|Chrome|uk|met|P26|
|W-26|Firefox|en|met|P26|
|W-26|Firefox|uk|met|P26|
|W-26|Safari-on|en|met|P26|
|W-26|Safari-on|uk|met|P26|
|W-27|Chrome|en|met|P27-en|
|W-27|Chrome|uk|met|P27-uk|
|W-27|Firefox|en|met|P27-en|
|W-27|Firefox|uk|met|P27-uk|
|W-27|Safari-on|en|met|P27-en|
|W-27|Safari-on|uk|met|P27-uk|
|OB-8 s3|Chrome|en|met|P8|
|OB-8 s3|Chrome|uk|met|P8|
|OB-8 s3|Firefox|en|met|P8|
|OB-8 s3|Firefox|uk|met|P8|
|OB-8 s3|Safari-on|en|met|P8|
|OB-8 s3|Safari-on|uk|met|P8|

**Not met list:** none.

**Not run list:** none.

**Replaced:** W-25, W-26, W-27 and OB-8 (step 3) replace the US-06-16-ops results (2026-12-21, build `881c645`, kept by US-06-27-ops).

**Kept:**

| Rows | Recorded by |
| --- | --- |
| W-24, W-28, W-29, D-9, OB-4, OB-8 (Welcome, steps 1 and 2) | US-06-16-ops, 2026-12-21, build `881c645` |
| OF-2, OF-4 | US-06-27-ops, 2026-12-22, build `40e11f8` |
| every other row and run | US-06-16-ops and the earlier results runbook §1 names |

## Left for the human

None.

## Notes for review

- **Empty buttons (spec-review F7, kept here on the human's instruction):** after Cancel the owner saw Create Weekly Plan and Carry Forward Last Plan stacked, centred, of equal width, about two thirds of the card (screenshot, Chrome `en`), and ruled: "Кнопки Create Weekly Plan and Carry Forward Last Plan  відповідають дизайну це не дифект [screenshot]. Не потрібно переробляти". This supersedes "full width" of the US-06-09-web NFR-006 deferred check. Spec v3 and the runbook expect the ruled layout; W-27 is judged from P27 with no new run (spec → Steps 4). For `uk` the layout rests on the owner-confirmed "same block and buttons" (c).
- Week O for W-25 (spec-review F6) was approved at `HUMAN_SPEC_APPROVAL`.

## Feedback addressed

Spec v3: (1) runbook W-27 and §6 item 2 expect "stacked, centred, of equal width"; the six W-27 lines are `met`. (2) runbook §3, §5 Data, W-25 and §6 item 2 name week O.
