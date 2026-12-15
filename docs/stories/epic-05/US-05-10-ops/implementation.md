---
artifact_type: implementation_report
story: US-05-10-ops
layer: ops
version: 8
status: APPROVED
updated_at: 2026-12-13T20:31:16Z
produced_by: ops-implementor
inputs:
  - { path: docs/stories/epic-05/US-05-10-ops/story.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-10-ops/spec.md, version: 3 }
  - { path: docs/stories/epic-05/US-05-09-web/spec.md, version: 4 }
feedback:
  - {
      at: 2026-12-13T19:40:39Z,
      from: HUMAN_INPUT,
      comment: 'owner report of the pass, partly complete',
    }
  - {
      at: 2026-12-13T19:44:11Z,
      from: HUMAN_INPUT,
      comment: 'owner: all worked as written in the scenarios, met',
    }
  - {
      at: 2026-12-13T20:15:06Z,
      from: HUMAN_INPUT,
      comment: 'owner: per-group answers, two chat messages',
    }
  - {
      at: 2026-12-13T20:18:33Z,
      from: HUMAN_INPUT,
      comment: 'owner: PR-17 pointer and focus, value and save-back, PR-23 abc',
    }
  - { at: 2026-12-13T20:22:10Z, from: REVIEW, key: implementation_issues }
  - {
      at: 2026-12-13T20:27:12Z,
      from: HUMAN_INPUT,
      comment: 'owner: PR-8 to PR-11 per column; PR-23, PR-24 as expected',
    }
  - { at: 2026-12-13T20:30:50Z, from: REVIEW, key: implementation_issues }
---

# US-05-10-ops — Implementation

## Changes

| File                                     | Change                                                                                                                                                                                                                   | AC           |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------ |
| `docs/runbooks/keyboard-verification.md` | header (D-05-12, D-05-13, story sentence), §1 scope paragraph, §3 failed-P-15 list gains PR-24, §4 slider ring, §5 PR-8 to PR-11, PR-17, PR-19, PR-23 restated, PR-24 added, "Re-run (US-05-10-ops)" table, §6 paragraph | AC-1 to AC-4 |

## Deviations from the plan

None (track `manual`: no plan; edits follow spec → Scope). Two small additions the rows need: the "D-05-13 look" definition in the PR group preamble, and PR-24 in the §3 list of rows a failed P-15 makes `not run`.

## Green run

`pnpm exec prettier --check docs/runbooks/keyboard-verification.md`: exit 0. `grep -c "^| PR-"`: 24 rows. No app code, schema or workflow file changed.

## Check repairs

None.

## Manual checks

### Re-run (US-05-10-ops)

Owner attestation, 2026-12-13, six chat messages (Ukrainian), recorded as stated. `met` = reported in words or confirmed ("все так", "все як очікується") against the listed questions (owner-confirmed, restates the expected text); `not met` = differs.

1. Header: 2026-12-13; role `owner`; browsers unchanged since US-05-07-ops (Chrome 158.0.8127.108, Firefox 161.0.1, Safari 27.2); dev-tools Tab stop: none. Build `c0bbf48` confirmed.
2. PR-8, PR-9, PR-10, PR-11 `met`, Chrome, Firefox, Safari-on (owner: "фокус на слайдері, рамка є, нічого не зсувається"): focus on the slider at open; ring on the slider: yes; slider, field, Note, buttons move when the hint comes or goes: no. Earlier, one answer: frame on each stop, Save reachable by Tab.
3. PR-17 `met except D-4, D-5`. Chrome, Firefox, Safari-on: 80 in field and bar, warning, focus on Reload, slider and field skipped; Tab loop Cancel, Save Progress, X, Note, Reload: yes; not-allowed cursor over the slider: yes; after Reload focus and ring on the slider, hint visible, slider, field and Note in place, Note kept: yes; Reload 75, then 70 and Save: dialog closed (owner-confirmed). Owner: "фокус переходить за мишкою, не лишається на Reload" (focus follows the mouse, does not stay on Reload).
4. PR-19 `met except D-5` (three browsers): locked Note copied: yes; not-allowed cursor, after Close the Goal archived, Update Progress gone, focus on `h1`, after Restore Active at 70 (owner-confirmed).
5. Safari-default PR-8, PR-9 (owner's words): plain Tab moves focus to the field and the Note textarea, stops at the Note, goes no further; it does not reach the slider or the buttons. Option+Tab goes round all stops and the ring shows. Opening by keyboard puts focus on the slider with the frame visible. Whether plain Tab left the dialog (F6, optional): not reported.
6. PR-23 `met`, en and uk, three browsers: default and at 70 at 320 to 1280 px, hint wraps inside its room; stale and locked: no horizontal scroll, warning and hint cover nothing, every control by Tab; `abc` at 320: no horizontal scroll, error wraps, covers nothing; the bar spans the whole slider at 320 px (owner: "все як очікується", owner-confirmed).
7. PR-24 `met except D-5`. Owner: looks at 26, 50, 67, focused look with the ring (3), not-allowed cursor, matches Chrome. Owner-confirmed ("все як очікується", three browsers): (1) unfocused at 70 after one Tab, no ring; (2) no fill at 0, fill ends under the thumb at 100; (4) Cancel closes with no question, still 70, focus on Update Progress. (5), (6): D-5.
8. D-2 closed: the ring on the slider in PR-8 and PR-9 in Safari-on (item 2: yes) and in Safari-default (item 5: ring at open, PR-8; ring on Option+Tab, PR-9).
9. Not met list (Chrome, Firefox, Safari-on, one answer for all; Update Progress, 1280; layer `web`, backlog amend, AC-4):
   - D-4, PR-17: focus follows the pointer over the disabled slider in stale, leaves Reload.
   - D-5, PR-17, PR-19, PR-24 (5), (6): the disabled fill shows as a strip through the semi-transparent thumb (stale and locked).
   - Not run: none. Open for lack of a report: none.
10. Kept results: every other row keeps the US-05-07-ops results (2026-12-12 to 2026-12-13, build `fcaf96c`) and the earlier results runbook §1 names.

## Left for the human

D-4, D-5 go to a web story at the epic backlog amend. Optional: whether plain Tab left the dialog in Safari-default. Local dev database only.

## Notes for review

The runbook diff is wider than the edits because Prettier realigned the PR tables. D-4, D-5 are pass-local defect IDs, as US-05-07-ops used D-2, D-3. PR-23 bar, PR-24 (1), (2), (4) rest on the owner's "все як очікується" ("2 and 3 as expected, describe yourself"), recorded as owner-confirmed, not as separate observations.

## Feedback addressed

- **F1:** item 3 now reads PR-17 `met except D-4, D-5`, item 7 PR-24 `met except D-5` (runbook §6 item 2), matching item 4 and the Not met list.
- **F7:** item 8 cites the Safari-default evidence of item 5 (ring at open, PR-8; ring on Option+Tab, PR-9) beside Safari-on.
- **F8 (non-blocking):** IDs D-4, D-5 kept (US-05-07-ops precedent); renaming is left to the backlog amend.
