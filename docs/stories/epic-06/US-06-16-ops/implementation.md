---
artifact_type: implementation_report
story: US-06-16-ops
layer: ops
version: 3
status: APPROVED
updated_at: 2026-12-21T19:16:55Z
produced_by: ops-implementor
inputs:
  - { path: docs/stories/epic-06/US-06-16-ops/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-16-ops/spec.md, version: 4 }
feedback:
  - { at: 2026-12-21T19:00:48Z, from: HUMAN_INPUT, comment: the owner's answers to the manual pass }
  - { at: 2026-12-21T19:05:40Z, from: REVIEW, key: specification_gap }
---

# US-06-16-ops - Implementation and recorded pass

## Changes

| File | Change | AC |
| --- | --- | --- |
| docs/runbooks/keyboard-verification.md | header, §1, P-19 to P-24, §4, groups W (29), OB (10), OF (4), SR (3), GD-13, D-9, Re-run, §6. Spec v4 round: W-9 expects Add a goal when shown (FR-051), W-8 in visual order, P-20 without version numbers | AC-1 to AC-5 |

## Deviations from the plan

None (manual track). W-23 is mark C (its spec).

## Green run

prettier --check on the runbook exit 0; pnpm format:check exit 0; pattern-check --gate clean; each new ID is one row; no db:psql, SQL, credential or host added.

## Check repairs

None.

## Manual checks (§6 results; owner's words, screenshots in words)

Header: 2026-12-21; owner; build 881c645; Chrome 158.0.8127.108, Firefox 161.0.1, Safari 27.2 (owner: versions unchanged); dev mode, https://localhost:3000; dev-tools Tab stop: no (owner: Tab reaches no dev-tools element). Owner: all rows are the same in the three browsers unless stated; Safari-on by Option+Tab. «owner-confirmed» = the owner agreed to the agent's expected text.

| Group | Result |
| --- | --- |
| P-19 to P-22 | met: seven active Goals; plan 40/30/10/20 -> "fully allocated", Total 100%; WF-7 to 10 -> "not allocated" warning, Needs Review, Total 90%, "Not allocated: 10%", badge Current v4 (earlier plans existed, so not v2); WF-6 archived -> row tinted, Archived badge and icon, reason "Some goals are no longer active. Edit the plan to remove them, or restore or reopen them."; Comparison lists G-Active, G-Search under Unplanned Attention. Goal names carry the prefix "Goals " |
| W-1 to W-7 | met, Chrome, Firefox, Safari-on, Safari-default (W-1, W-3 same). W-1 ring on the link. W-3 dimmed days from Jan 25 unreachable, "You can plan up to 4 weeks ahead." W-4 redirect to Monday, tab=history, Back leaves. W-5 landings: C+4 title with Next inactive; Previous on Previous; the tab; Wednesday -> range button; Go to the current week -> title; skeletons seen. W-6 finalized Dec 7-13, not finalized Dec 14-20, C+5 "This week is not open for planning yet". W-7 rings on all; K Empty, Tab reaches Create Weekly Plan; C+1 the carried draft |
| W-8, W-9 | met with notes. Tab order per row: handle, Planned, Remove; then Add a goal, Cancel, Confirm (the visual order the row names). Blocked Confirm: ring, Enter, Space, Cmd+Enter send nothing; uk same. Remove row 2: focus on the next row's Planned; last row: on Add a goal. Save: Ctrl+Enter and Cmd+Enter in Chrome, Safari; Firefox only Cmd+Enter (F-6, known). Safari-default same. W-9 (spec v4: after the last field, Add a goal when shown): Enter in the last Planned moves the focus to the Add a goal select, as the row expects |
| W-10 to W-15 | met. W-10 Space or Enter picks up, tint and shadow, arrows move, drop keeps the focus on the handle; line "Moving "Goals WF-1": position 1 of 4. Use the arrow keys to move it, Space or Enter to drop it, Esc to cancel."; "Dropped"; Esc "Move cancelled"; one row: handle disabled, Tab skips it. W-11 VoiceOver: each step once, "Reorder: Goals WF-1 Press Space or Enter to pick the goal up, ... Escape to cancel., selected, toggle button"; NVDA not run. W-12 to W-15 owner-confirmed (W-14: after Cancel focus on Create Weekly Plan; plans created). Owner's early line "keyboard cannot reorder" (Q3) is superseded by W-10 |
| W-16 to W-19 | met. W-16 focus on the title, v2. W-17 warning "This plan was changed somewhere else and now has a newer version. Your changes were not saved.", focus on Reload Current Plan, Reload shows B's data. W-18 dialog on the four exits, focus on Stay on Page, Tab loops, Cmd+R browser prompt; after Stay focus on Next / Comparison / language toggle, on the title after Back and Cmd+R. W-19 as expected |
| W-20 to W-22 | met, owner-confirmed; ring on About rounding, Tooltip "Percentages are rounded for display; totals are calculated from exact tracked minutes." |
| GD-13 | met, Chrome, Firefox (Safari n/a): alert "Couldn't check your weekly plans.", Try again, focus on Cancel; rest as expected. WF-1 was archived once by mistake and restored |
| Re-run | met. GD-5 to GD-8 (WF-2), D-1 to D-5 (Alpha), focus on the title with a ring. F-1, GF-1 as expected. N-1, N-4: active link differs in colour and background, ring, Collapse reachable, collapsed icon on a tinted rounded background. Dialog texts of WF-2 and Alpha not captured (the weeks line is seen on WF-1 in GD-13) |
| OF-1, OF-3, OF-4 | met. OF-1 toast "Couldn't save the weekly plan / Your numbers are kept. Try again.", banners "Couldn't save the contribution. Try again." and "Couldn't save the progress. Try again." (G-Active used, not G-Progress). OF-3 owner-confirmed. OF-4 (Chrome): Offline, switch window and back: "nothing happens" (recorded apart) |
| OF-2 | Archive Project met (Alpha used, not Delta): banner "Couldn't archive the project. Try again." NOT MET: Restore Goal (G-Archived row) and Log out offline show the browser page "No internet" (a page load); after Online G-Archived is still archived, the session is alive; Firefox same |
| OB-1 to OB-10 | met, owner-confirmed. OB-3: no focus on open. OB-5: Tab order language toggle, Skip Setup, Planned, Remove, Back, Confirm; disabled handle skipped; Tab stops on the language toggle first. OB-7: no focus on open. OB-9: Dashboard, no toast, no visible focus; Back as expected |
| 320 px, en and uk | met, owner-confirmed: W-24 to W-29, D-9, OB-4, OB-8 (360, 640, 359 as named): no horizontal scroll, texts readable, controls reached by Tab and scrolled into view. W-29 scrollWidth 320. W-25 "Goals selected: 7. Only active goals of active projects are listed." / "Обрано цілей: 7. У списку лише активні цілі активних проєктів." |
| Safari-default | met: W-1, W-3 above; W-8, W-18, OB-1, GD-6/GD-7, D-2/D-3, F-1, GF-1 "yes" each |
| SR | met. SR-1 307, location https://app.example.test/en/login. SR-2, SR-3 302, location https://app.example.test/en/login?google-error=failed, cache-control no-store, referrer-policy no-referrer |

## Feedback addressed (spec v4)

| Change | Result |
| --- | --- |
| W-9 row: Add a goal when shown, else Confirm | runbook edited; owner's observation meets it, W-9 `met`, removed from Not met |
| W-8 row: visual order | runbook edited; owner's Tab order matches, `met` |
| P-20: no version numbers | runbook edited; owner saw Original and a newer Current, `met` |

## Not met

| ID | Row | Column | Page, width | Defect | Owner layer |
| --- | --- | --- | --- | --- | --- |
| OF-2 | Restore Goal offline | Chrome, Firefox | Contributions, 1280 | page load ("No internet") instead of a failure state | web (US-00-36-web) |
| OF-2 | Log out offline | Chrome, Firefox | any page, 1280 | same | web (US-00-36-web) |

## Not run

W-11 NVDA: no Windows machine (standing, C5). Touch: Chrome emulation only.

## Left for the human

The owner's edit of ADR/README stays out of scope. Open from spec: M rows not re-run (no header-menu file in the diff): confirm at approval.

## Notes for review

Owner attestation: every line above is the owner's words or owner-confirmed against the expected text; the agent made no check. Transcript: scratchpad us-06-16-answers.md.
