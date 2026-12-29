---
artifact_type: implementation_report
story: US-08-01-ops
layer: ops
version: 4
status: APPROVED
updated_at: 2026-12-29T22:31:31Z
produced_by: ops-implementor
inputs:
  - { path: docs/stories/epic-08/US-08-01-ops/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-01-ops/spec.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-15-web/spec.md, version: 3 }
feedback:
  - { at: 2026-12-29T21:57:41Z, from: HUMAN_INPUT, comment: "owner answered every group of the manual pass" }
  - { at: 2026-12-29T22:03:27Z, from: REVIEW, key: implementation_issues }
  - { at: 2026-12-29T22:30:25Z, from: IMPLEMENTATION, comment: "owner answered the repeat asked for F1 to F3" }
---

# US-08-01-ops — Implementation

## Feedback addressed

2026-12-29T22:30:25Z: F1 to F3 repeated by the owner, all `met` (Rows).

## Changes

| File | Change | AC |
|---|---|---|
| `docs/runbooks/keyboard-verification.md` | Reflection pass; unchanged since v1 | AC-1 to AC-4 |

## Deviations from the plan

None.

## Green run

Exit 0: `prettier --check` on the runbook, `pattern-check.mjs --gate`, `pnpm format:check`; `git diff --stat -- apps packages` empty. No code changed: no lint, typecheck, test.

## Check repairs

None.

## Manual checks

### Owner attestation

Chat, translated; the repeated parts on 2026-12-30. **O** = stated; **S** = screenshot; **OC** = owner-confirmed wording.

| Header | Value |
|---|---|
| Check date | 2026-12-29; repeat 2026-12-30 |
| Role | owner |
| Safari version | 27.2 (21625.2.8.18.4), as in US-07-01-ops (O) |
| Build commit | `b849a336`, `pnpm dev`, local |
| Dev-tools Tab stop seen | no |
| Dates of week M | Dec 21 – 27, 2026 (E Dec 14 – 20, X Dec 7 – 13) |
| DB-21, DB-22, DB-3 account | S |

### Data (account R)

| AC | Row | Result | Observed |
|---|---|---|---|
| 1, 2 | P-29 to P-32 | met | O: one JSON line, 25 weeks all Pending Reflection (S); 14 Active Goals, E the Previous Week (S); two plan versions, progress updated, 27 past weeks (S); 16 entries, Tracked Time 4 h 40 min |

### Rows

Default: Safari-on 1280 px; def = Safari-default.

| AC | Row | Result | Observed |
|---|---|---|---|
| 1 | RF-1 | met | O: 25 links, Load more; after it focus on Jun 29 – Jul 5, button gone; Enter opens that week |
| 1 | RF-2 | met | O: stops matched; v1: Focus 39.3%, Unplanned 60.7%; Enter on v2: 50%/50%; focus stays on the pill; Tracked Time and charts unchanged |
| 1 | RF-3 | met | O: focus alone opens nothing; Enter/Space open, Enter/Esc close, focus stays on the day; Tab closes it, goes to the next day. S, VoiceOver on Tuesday: "Tuesday: 2 h. R-1: 1 h and Same name (Reflect Two-aaa…): 1 h, button"; O: nothing more after Enter |
| 1 | RF-4 | met | O: Space/Enter removes and restores R-1 (struck through), Other goals too; Select all restores all; focus stays; comparison unchanged. S: eleven rows, seven days, "–" |
| 1 | RF-5 | met | O: Enter opens it, focus stays; Tab to Current Plan. S: 14 Goals by name, no Other goals, chips or Select all; R-1 40% to 25%, −15 pp red; R-2 0% to 30%, +30 pp; R-10 0% to 10% |
| 1 | RF-6 | met | O: Enter adds a line; "Saving…", "Saved"; caret stays; VoiceOver: typed text, "Saving", "Saved", once; text kept after Cmd+R; Finalize Week unavailable while saving |
| 1 | RF-7 | met | OC (1)–(3); O: after Retry focus on "Your Reflection", all came back. S: "Couldn't load the week", Try again, "Save Failed", Retry, text kept; then "Saved" |
| 1 | RF-8 | met | O: banner; fields read-only, Finalize Week unavailable with its hint; after Load: tab B's changes, tab A's not kept. S: focus on "Your Reflection" before and after |
| 1 | RF-9 | met | O: opens on Cancel; Tab, Shift+Tab and Option+Tab go round Cancel and Finalize Week; after Esc or Cancel focus on the page's Finalize Week; still pending. S: dialog names week and locked items |
| 1 | RF-1 (def) | met | O: Option+Tab to Nov 2 – 8, 2026; `/en/reflection?week=2026-11-02` opened; "there was no focus". OC: as expected |
| 1 | RF-3 (def) | met | O: focus alone opens nothing; Enter opens and closes, focus on the same day; plain Tab does not move; Option+Tab goes to the next day, closing an open card; Enter or Space opens; Esc closes. OC: as expected |
| 1 | RF-4 (def) | met | O, chip R-1: first Space, chip struck through, row gone, focus on the chip; second, row back, chip active, focus on the chip |
| 1 | RF-9 (def) | met | O: Esc or Cancel returns to Finalize Week. Repeat, four presses each: plain Tab, the frame stays; Option+Tab, Cancel to Finalize Week, then stays. No focus on the page behind reported |
| 1 | RF-10 | met | OC; O: VoiceOver spoke the banner once, no toast; words not given (S caption: title only). S: (1) "The week was not finalized: its data changed", focus on title, Tracked Time 5 min; (2) focus on title, Finalized |
| 2 | RF-11 (320) | met | O: `en`, `uk` 320/320, readable, Load more works. S: the dev indicator overlaps it (dev only) |
| 2 | RF-12 (320×640) | met | O: `en`, `uk` 320/320 in all states; fields stop at 2,000 with "The limit is reached."; card inside the screen, day and Total whole, no scrollbar over them; all readable, both buttons reachable |
| 3 | RF-13 | met | OC: both open the review of M, Pending Reflection |
| 3 | RF-14 | met | OC; O (3): no second dialog, Finalized, focus on title, no failure banner, no toast. S: (1) "Couldn't load the week", focus on title; (2) "The week could not be finalized", Retry Finalization, no Finalize Week; (4) "Past week · Finalized", no Review Week, no Updated line |
| 1 | RF-15 | met | O: stops as RF-2 up to About rounding, then none. S: "Finalized on Dec 29, 2026, 11:18 PM", answers as text, third "No answer." |
| 3 | RF-16 | met | OC. S: (1) no review link or Edit Plan; (2) rows shown "Finalized", no actions; (3) both events "Finalized"; (4) M Finalized with time |
| 2 | RF-17 (320) | met, one part not run | O: `en`, `uk` 320/320, readable, no overlap. |
| 4 | DB-21 | met | O: stops as the row, focus visible; View Plan opens that week, no Edit Plan. S: badge, banner, no Insights links. Also pressed Review Week; no focus visible on either opened page |
| 4 | DB-22 (320) | met | O: `en`, `uk` 320/320, readable, no overlap, clipping or page scroll |
| 4 | DB-3 | met | O: Tab reaches About rounding, Tooltip opens, Esc closes, focus stays (S: Tooltip) |
| 4 | DB-3 (def) | met | O: Option+Tab, same; plain Tab does not move through the page |
| 4 | W-6 | met | OC: link before the tabs, focus visible. S: Dec 7 – 13 "Past week · Not finalized", "No confirmed plan", link; Dec 21 – 27 "Past week · Finalized", no link |
| 4 | W-24 (320, 360) | met | O: 320/320, two pages, two locales, readable, no overlap; 360/360, `en` and `uk` (one answer for both weeks), icon shown, all readable, nothing covered, no horizontal scroll. S (321, 338 px): no icon, control stacked, link whole, name wraps |
| 4 | DB-7 (1) | met | O: 1 min on R-1, sidebar Dashboard: Updated went by itself, no toast; Tracked Time 11 to 12 min; focus on the sidebar Dashboard |
| 4 | DB-7 (4) | met | O: 1 min save, log out, sign in: no Updated line. S: 11 min |

Chrome, Firefox: `n/a` (D65). **Not met:** none.

**Not run:**

| Row (part) | Reason | Who can run it |
|---|---|---|
| RF-17, "the unbroken answer wraps" (Safari-on, 320) | M was finalized with short answers (restored after RF-12) | the owner, another week |

**Changed rows not re-run:** DB-1, 2, 4 to 6, 8 (components moved); DB-9, W-4 (retry hook, schema moved); W-22 (hook of DB-3); M-13 (covered by DB-7 (4)); OB-1 (P-29 lands on Welcome).

**Kept:** other rows and runs (runbook §1); DB-21, DB-22, DB-3 replace US-07-01-ops.

## Left for the human

Optional: RF-17's Not run part.

## Notes for review

- Gaps: Not run; RF-10 VoiceOver words; RF-3 (def) focus after Esc (OC only); W-24 review link not named at 360 px ("whole" on 321, 338 px).
- RF-1 (def): no focus on the opened week; the row asks for none.
- RF-9 (def): from the repeat; first report: the focus goes round.
