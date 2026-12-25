---
artifact_type: implementation_report
story: US-07-01-ops
layer: ops
version: 6
status: APPROVED
updated_at: 2026-12-25T11:31:39Z
produced_by: ops-implementor
inputs:
  - { path: docs/stories/epic-07/US-07-01-ops/story.md, version: 2 }
  - { path: docs/stories/epic-07/US-07-01-ops/spec.md, version: 2 }
  - { path: docs/stories/epic-07/US-07-08-web/spec.md, version: 3 }
feedback:
  - { at: 2026-12-25T01:07:55Z, from: HUMAN_INPUT, comment: "Part 1 observations" }
  - { at: 2026-12-25T01:21:35Z, from: HUMAN_INPUT, comment: "DB-7, DB-9; DB-21, DB-22 off condition" }
  - { at: 2026-12-25T01:28:06Z, from: HUMAN_INPUT, comment: "Decision: it stands for part 2" }
  - { at: 2026-12-25T01:33:08Z, from: REVIEW, key: implementation_issues }
  - { at: 2026-12-25T11:31:00Z, from: HUMAN_INPUT, comment: "Part 2 header, DB-21, DB-22, DB-7 (2)" }
---

# US-07-01-ops — implementation

## Changes

|File|Change|AC|
|-|-|-|
|`docs/runbooks/keyboard-verification.md`|Dashboard rows|AC-1 to AC-4|

## Deviations from the plan

AC-3: part 2 off condition.

## Green run

HEAD `93270a2`: Prettier on the runbook, `pattern-check.mjs --gate`, `pnpm format:check` exit 0; no diff in `apps`, `packages`; no SQL or request command in the runbook rows. Lint, typecheck, test: not run (no tooling change).

## Check repairs

None

## Manual checks

`on` = Safari-on, `default` = Safari-default.

### Part 1

**Header:** check dates: 2026-12-24 to 2026-12-25; role: `owner`; Safari: unchanged since US-06-30-ops, per owner (27.2 (21625.2.8.18.4)); build: `93270a2` (`pnpm dev`; not contradicted by the owner); dev-tools Tab stop seen: no; current week: 2026-12-21 to 2026-12-27.

**Owner attestation** (in English). "shot" = owner's screenshot; "confirmed" = owner-confirmed. Owner: `en` and `uk` behave the same unless named; none was.

|Rows|Column|Result|Observed|
|-|-|-|-|
|P-25 to P-28|on|met|P-25 shot: Current v3, Goals 20/20/15/10/10/10/5, total 90%, Needs Review, Original v1 kept; WF-8 renamed from 78 to 98 characters before the DB rows. P-26 shot: all five entries, 7 h 20 min. P-27 (A) shot: "Start with your first project", 0 min, "—" "No confirmed plan", no plan link. P-28 (B): steps 1 and 2 filled, stopped on step 3|
|DB-1|on|met|Stops Edit Plan, both period pills, each framed. Focus stays on Previous Week after Enter (`?period=previous`, Dec 14-20), Back (current week) and Forward. Cmd+R: previous week kept, focus gone; Back: no focus visible. Edit Plan: `/weekly-focus?week=2026-12-21`, no focus visible|
|DB-2, DB-3|on|met|Both version pills by Tab; Space or Enter switches, focus stays on the pressed pill, pressed pill has the background; tables, Attention cards, "Focus Goals (v1)/(v3)", Insights follow; Tracked Time 7 h 20 min in both; WF-6 with Archived badge on v1 (confirmed). "i" reached after the unplanned Goals, rounding text on focus, Esc hides it, frame stays|
|DB-4 to DB-6|on|met|Stops: comparison Goals in order, G-Active, G-Search, "i"; then seven Focus Goals links (shot: This week, All time, Progress). WF-7, WF-8 open Goal Details, Back returns; no focus visible. Shot: 90%, Needs Review; insights Underallocated (10%), Unplanned attention (11.4%, 50 min), Above the plan WF-8 (+35.9 pp), WF-7 (+30.9 pp). Only stop in Insights: Edit Plan, opens `week=2026-12-21`, no focus visible|
|DB-7|on|met|(1) sidebar: "Updated. The values include your latest changes.", focus stays on sidebar Dashboard, new time, line gone after about 5 s. (2) Back: the line appears, no focus visible; owner: it "went away by itself"; Back from `/contributions` after a save of 1 min: Tracked Time grows by 1 min (owner). Shots: no control, no toast. (3) VoiceOver read the line once|
|DB-8 (`en`, `uk`)|on|met|320 / 320; all readable, no overlap; Archived badge on v1 readable (confirmed); `uk` shots: names wrap whole|
|DB-9 (`en`, `uk`)|on|met|Shot (wide): load error, Try again, period pills; no date, plan link, version pill or values. Failed Enter: same block, focus on Try again. After the api started: page loads, focus on title. Error 320 / 320. Owner: "there was no toast"|
|DB-10, 11, 13, 14, 16 to 18|on|met|10: stops, Create Project confirmed. 11: whole name in title; Create First Goal only, Project chosen; Back returns. 13: "Your 2 projects have no goals yet", one action to Create Goal, no panel (1234 px; unchanged at 1280). 14: Create Weekly Plan, Add Contribution; first opens `week=2026-12-21`, no focus; second opens the dialog, focus on Project; Esc: framed title. 16: "No active goals", Go to Goals opens `goals?view=all`. 17: "No active projects", Go to Projects opens the list on All. 18: focus on Contributions title after save; 30 min, "No weekly plan", pills greyed and skipped; stops confirmed; link opens Contributions|
|DB-12, DB-15 (`en`, `uk`)|on|met|Each 320 / 320, readable; DB-12 shot: whole Project name on three lines; DB-15 shot: cards and both actions stacked|
|DB-19, DB-20|on|met|19: stops confirmed; no version pills or "i"; shot: "—" "No actual data", Planned 60%, Actual "—"; last stop opens the current Weekly Focus. 20: dialog, focus on Project, no `dialog` in the address, focus loops, Esc: title; Back: Dashboard, Forward: list, no dialog; Stay keeps choice, Discard: title (confirmed)|
|Re-run CA-1, CA-7 to CA-10|on|met|CA-1: focus on Project (confirmed). CA-7: closes, questions confirmed, also with only a Project chosen. CA-8: Tab stays in the dialog, so an outside click (not a sidebar link) raised Unsaved Changes; Back: focus on Stay on Page, Discard opens Dashboard; Cmd+R, Cmd+W: Safari's question. CA-9: closed, no toast, focus on Add Contribution. CA-10: outline button by the section heading; focus on Hours; Project, Goal are not stops; order and loop confirmed; Esc and save (10 min): focus back on the button|
|Re-run CL-10, OB-9, OB-10|on|met|CL-10 mirrored (filter Dec 21-27, entry dated Dec 9): saved line shown; Show that week: line gone, filter Dec 7-13, focus on From; Close: focus on Add Contribution. OB-9: Dashboard, no toast, no focus visible; Back: "Review your first goal" with Goal 1. OB-10: Dashboard, no dialog; one Project, one Goal|
|DB-1, 2, 3, 20 (1), CA-1, CA-7|default|met| Option+Tab: same controls and order as Tab in `on` (confirmed; CA-1, CA-7 "works the same"). DB-20 (1): Enter opens the insight's Add Contribution, Esc: title (confirmed)|

### Part 2

**Header:** check date: 2026-12-25; role: `owner`; account "Second User" (not S), Previous Week Dec 14-20; current week: 2026-12-21 to 2026-12-27; Safari and build: "the same" as part 1, per owner; dev-tools Tab stop seen: no.

**Owner's decision** (2026-12-25, "Variant 2"): this run replaces one on S; Not run 1 and 2 accepted.

|Rows|Column|Result|Observed|
|-|-|-|-|
|DB-21, but for the version pills (Not run 1)|on|met|Owner: "by Tab we pass: View Plan, Current Week, Previous Week, the goals in Attention Comparison (including those of the Unplanned Attention section), i, the goals of Focus Goals (v1)". Shots: the row's badge and banner, no link in Insights. Enter on View Plan: `/en/weekly-focus?week=2026-12-14`, week 14-20 Dec, no Edit Plan button (shot agrees), no focus visible|
|DB-22 (`en`, `uk`), but for long names (Not run 2)|on|met|Each 320 / 320. Owner: "everything is readable, nothing overlaps, in uk as well as in en"|

### Not met list

None named.

### Not run list

Part 2 (`on`); the owner can run both on S from 2026-12-28 to 2027-01-03.

1. DB-21, both version pills: only v1 there; accepted by the owner, 2026-12-25.
2. DB-22, long names (WF-7, WF-8): short names there; accepted by the owner, 2026-12-25.

### Kept results

As spec → Results → Kept.

## Left for the human

Optional: Not run 1 and 2.

## Feedback addressed

- F1, F2, F4: answers recorded in DB-21, DB-22, the part 2 header and DB-7 (2); accepted gaps stay `not run`.

## Notes for review

- F3 is for the owner at the gate.
- No visible focus where no row expects one (DB-1, 4 to 7, 14, 21, OB-9).
- One width pair per 320 px row.
