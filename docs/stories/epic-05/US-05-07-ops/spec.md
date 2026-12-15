---
artifact_type: specification
story: US-05-07-ops
layer: ops
version: 2
status: APPROVED
updated_at: 2026-12-12T20:52:22Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-05/US-05-07-ops/story.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-07-ops/context.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-07-ops/clarification.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-03-web/spec.md, version: 4 }
feedback:
  - { at: 2026-12-12T20:51:11Z, from: SPEC_REVIEW, key: changes_required }
---

# US-05-07-ops — Verify the Progress screens by keyboard

## Summary

The keyboard runbook gets a `PR - Progress` group for Goal Details (Progress section, Progress
History) and the Update Progress dialog, two 320 px rows in `en` and `uk`, three smoke rows, and
re-stated GD and CG rows. The owner runs the pass in Chrome, Firefox and Safari before `REVIEW`;
`implementation.md` records it by exception. No app code changes.

## Acceptance criteria

- **AC-1** Given `docs/runbooks/keyboard-verification.md`, then §5 has the group `PR - Progress`
  with rows PR-1 to PR-21 of Verification → PR group, each with mark, width, action and expected
  result, and every deferred check of US-05-02/03/04/06-web maps to a PR row (Verification →
  Deferred rows). _(story AC-1; NFR-005; FR-050, FR-051, D35, D37; PRG-AC-03, 04, 20; D-05-06; C1, C3)_
- **AC-2** Given the runbook, then it has PR-22 (Goal Details with more than 10 Events) and PR-23
  (the dialog: default, `abc`, opening value, stale, locked) at 320 px, each run in `en`, then
  `uk`; expected: no horizontal page scroll, every control reachable by Tab; §4 names them.
  _(story AC-2; NFR-006, D33; FR-045; Mobile gate; C4)_
- **AC-3** Given the pass, then the owner runs the PR rows and the re-stated GD-1 to GD-4, GD-10 to
  GD-12 and CG-1 in Chrome, Firefox and Safari-on, and the smoke rows PR-8, PR-9, PR-14 in
  Safari-default; `implementation.md` records the §6 header, one observed line per group and
  column, and every `not met` / `not run` on its own line, in words, no screenshot; every `not
  met` becomes a story of its owning layer. _(story AC-3; NFR-005 Browsers, D39; infra/AGENTS.md →
  Recorded pass, Manual verification; C5, C6)_
- **AC-4** Given the runbook, then P-4, P-15 and P-16 make the Progress data through the UI only
  (no SQL, no finalized current week), and every PR row that changes a Goal's progress ends by
  saving that Goal's starting value back; Events stay. _(story AC-4; D-05-09, D-05-11; C2)_

## Out of scope

- Fixing a defect the pass finds (a `not met` → backlog amend; infra/AGENTS.md).
- A Finalized-marker row, any SQL-made Event, finalizing the current week (C2).
- ADR-021 browser checks (Proposed, R13).
- Save Progress blocked for a Note over 500: not a keyboard check; US-05-06-web specs.
- Outside click and mouse paths (keyboard pass); the FR-050 rules they share are covered by
  `update-progress-states.spec.tsx` "closes by %s with no question, the changes being lost" and
  "asks Stay on Page / Discard Changes while stale, by %s".
- Re-running rows EPIC-05 did not change: they keep their results named in §1 (infra/AGENTS.md).

## Design — ops

### Scope

One file: `docs/runbooks/keyboard-verification.md` (local dev only; no CI, no production). Edits:

| Where | Edit |
| --- | --- |
| Header | Rules line + NFR-006, D-05-06, D-05-09, D-05-11; intro + "US-05-07-ops adds the Progress screens and re-checks the Goal Details rows EPIC-05 changed" |
| §1 Purpose | + the Progress section, Progress History and Update Progress dialog of Goal Details |
| §1 | New paragraph "Scope of the US-05-07-ops pass": runs PR, re-runs table "Re-run (US-05-07-ops)"; Safari-default runs PR-8, PR-9, PR-14; every other row keeps the 2026-12-11 results of US-04-26-ops and the earlier results §1 names |
| §1 Columns | sixteen → nineteen smoke rows; list + PR-8 (button), PR-9 (dialog loop), PR-14 (Esc return) |
| §1 If it differs | failed setup list "P-1, P-3 to P-16" |
| §3 | P-4 rewritten; P-15, P-16 added; failure lines; save-back paragraph (below) |
| §4 | 320 px and locale line; control names (below) |
| §5 GD | GD-1 to GD-4, GD-10 to GD-12 expected texts re-stated (below); GD intro unchanged |
| §5 CG | CG-1 re-stated (below) |
| §5 | New group "PR - Progress (1280 px unless a row names a width)"; new table "Re-run (US-05-07-ops)" |
| §6 | item 2 group list + PR and the PR / Re-run lines; a US-05-07-ops paragraph; item 5 sentence |

### Steps

1. `IMPLEMENTATION` writes the edits above and the empty §6 template into `implementation.md`,
   then returns `NEEDS_HUMAN` asking for the pass.
2. Owner: S-1 to S-4; P-4 (fresh account only), P-15 once; per full column P-16, then the PR rows
   in ID order, then the Re-run rows; Safari-default the three smoke rows.
3. Owner reports one observation per group and column; the agent records it under "Owner
   attestation" (stage-contract → Manual checks).

Versions: browsers as found (S-2); app per `README.md`; nothing pinned by this story.

### Configuration

None. No variable or secret. Same local account and data in every browser (runbook §3).

### Failure

- A row that differs is `not met` with the owning layer (runbook §1); it blocks nothing in the run.
- A failed P-15 makes the rows that use G-Progress `not run`: PR-1, PR-5, PR-6, PR-8 to PR-17,
  PR-19 to PR-23 (PR-2 uses G-Full, PR-3, PR-4 G-Empty-<column>, PR-7, PR-18 are `C`); a failed
  P-16 makes PR-3, PR-4 `not run` in that column.
- Rollback: revert the runbook commit. Events made by the pass stay (D-05-09, D-05-11); G-Progress
  and G-Empty-<column> stay in the local database. Re-run is safe: P rows are once per account
  (P-16 once per column and pass, a new suffix `-2` on a repeat, ADR-015).

### Security

Local dev database only. No SQL in the new rows (P-4 loses its SQL). Nothing recorded beyond §1:
no credential, email, session value, hostname, UUID, screenshot. Note texts typed by the pass are
test text (`Locked-copy`), not personal. No §7 / §9 review needed.

## Runbook content

### §3 Data preparation

| ID | Action | Expected |
| --- | --- | --- |
| P-4 (new text) | G-Full's Goal Details: Update Progress, End, Save Progress (no SQL). A reused account where G-Full is already 100%: skip | G-Full 100%, still Active (BR-010), Mark as Completed and Update Progress both shown |
| P-15 | After P-3: on Alpha's Project Details, Create Goal "G-Progress"; on its Goal Details 14 saves with Update Progress: 5, 10, …, 70 | 70%; Progress History 10 rows, "Showing 10 of 14", Load more; a later pass: more than 10 Events |
| P-16 | Per full column, before PR-3: in Alpha, Create Goal "G-Empty-Chrome" / "-Firefox" / "-Safari" | Active, 0%, "No progress updates yet" with a primary Update Progress |

Save-back paragraph, added after "State-changing GD rows end in the starting state …" (kept): a PR row that saves progress ends by saving the Goal's starting value back
(G-Progress 70, G-Empty-<column> 0), so the next browser starts at the same value; Events cannot
be removed (D-05-09, D-05-11), so the history only grows and no expected text counts it. No PR row
saves on G-Active or G-Full. The current week is never finalized. Tab B is a second tab of the
same browser (Cmd+T, then the Goal Details URL); never sign in elsewhere (BR-003).

### §4 Conventions

- 320 px line: "Of the Goal, Contributions and Progress rows only CA-11, PR-22 and PR-23 run at
  320 px; PR-22 and PR-23 run in `en`, then in `uk` (switch with the "Language: EN" menu, FR-045)".
  The Locale line: "Locale `en` unless a row says otherwise".
- Control names, Progress: Update Progress, Mark as Completed, Progress History, "Showing X of Y",
  Load more, Try again, No progress updates yet; dialog: New progress (slider), "New progress,
  percent" (field), Note (optional), Cancel, Save Progress, Close (button and the X control),
  Reload Current Progress, Outdated.
- Throttle (PR-17, PR-20): Chrome and Firefox DevTools → Network, a slow 3G-class preset, on only
  for the timed step. Safari has no throttle: its "during the re-read" parts are `n/a` with that
  reason (A1: run them if the owner finds one). Offline (PR-21): Chrome and Firefox DevTools
  Network "Offline", online again before Cancel. Safari: PR-21 `n/a`; stopping the api fails the
  page re-read that follows the failed save too, so the load error replaces Goal Details and the
  dialog is gone (US-05-03-web → UI states).

### §5 GD and CG re-stated (new tail of the expected text; the rest unchanged)

Order on Goal Details: page actions → the Details card → the Progress section's Update Progress
(`outline`, when updatable) → the Progress History controls (the empty block's primary Update
Progress when empty and updatable; none for 1–10 Events; Load more above 10) → the Contributions
section. Table rows are never stops.

| Row | Expected (changed part) |
| --- | --- |
| GD-1 | "… the Overdue badge is not a Tab stop; the Details card's Project link is (Firefox: S-4); then Update Progress, then the Progress History controls in the order above, then the Contributions section's controls (CG-1 / CG-3)" |
| GD-2 | "Mark as Completed (primary), Edit, Archive; visible focus; then Update Progress, then the Progress History controls in the order above; then Add Contribution, the empty block (CG-1)" |
| GD-3 | "… Reopen Goal, Edit, Archive; visible focus; no Update Progress and no Progress History Tab stop; no Contributions section Tab stop (CG-2)" |
| GD-4, GD-10, GD-11 | + "no Update Progress and no Progress History Tab stop" before the Contributions part |
| GD-12 | "… the Progress, Progress History and Contributions controls too" |
| CG-1 | "after the page actions, the Project link, Update Progress and the Progress History controls in the order above: Add Contribution, then View all …" (rest unchanged) |

### §5 Re-run (US-05-07-ops)

| Group | Rows | Chrome | Firefox | Safari-on | Safari-default |
| --- | --- | --- | --- | --- | --- |
| GD | GD-1 to GD-4, GD-10 to GD-12 | run | run | run | `n/a` |
| CG | CG-1 | run | run | run | `n/a` |
| PR | `B` rows | run | run | run | PR-8, PR-9, PR-14 smoke; others `n/a` |
| PR | `C` rows | run | `n/a` | `n/a` | `n/a` |

`n/a` reasons: `C` rows are proved by their specs (D-03-09 (6)); Safari-default runs smoke rows
only (D-03-09 (2)); GD-1's smoke half (Option+Tab reaches a page action) is unchanged, so it keeps
its US-04-15-ops result (precedent US-04-26-ops, CA-7).

### §6 Results template

- Item 2 group list + PR; the US-05-07-ops pass has group lines PR, GD, CG per full column;
  Safari-default a PR smoke line; a PR-22 and a PR-23 line per full column and locale (scroll yes /
  no, every control by Tab yes / no); the PR-4, PR-17, PR-19, PR-20, PR-21 lines say in words where
  the focus landed; the PR-19 line says whether the locked Note copied; the PR-20 line names the
  Safari `n/a` parts (2), (3); the Safari-on PR line names PR-21 `n/a` (§4 Offline); the header gains the build commit; the lines sit beside the kept results §1
  names.
- Item 5: "Of the Goal, Contributions and Progress rows only CA-11, PR-22 and PR-23 run at 320 px."

## Verification

The checklist the owner runs (track `manual`: no plan, no `tests.md`). Evidence for every row:
the owner's observation in words, one line per group and column (C6); no screenshot.

### PR group

Goal G-Progress at 70% unless named; "dialog" = Update Progress opened from the Progress section;
"changed" = one ArrowRight from the value the dialog opened with (71 on G-Progress at 70). `C` titles are in `apps/web/src/features/goals/components/goal-details-gate/`.

| ID | Mark | Action | Expected |
| --- | --- | --- | --- |
| PR-1 | B | Tab through the page | order of §5 re-stated: Update Progress, Load more, then Add Contribution; ring on both; no row or cell a stop (PRG-AC-03, 20) |
| PR-2 | B | G-Full: Tab through; Enter on Update Progress; Esc | Mark as Completed and Update Progress both stops, in visual order; dialog at 100%; Esc: focus on Update Progress; still Active (§3.1, BR-010) |
| PR-3 | B | G-Empty-<column> (before PR-4): Tab through Progress and History; Enter on each Update Progress, Esc | two stops: `outline` in the Progress heading, primary in "No progress updates yet"; each opens the dialog; Esc returns the focus to the one pressed |
| PR-4 | B | G-Empty-<column>: Enter on the empty block's Update Progress, ArrowRight, Tab to Save Progress, Enter; then save 0 back from the section button | closed, no toast (FR-049); one Event, empty block gone; focus on the page title `h1` (record what it shows); after the save-back focus on Update Progress |
| PR-5 | B | Tab to Load more, Enter; repeat until it is gone | label kept while busy, focus stays on Load more while pages remain; after the last page focus on the row header of that page's first row, with the ring (D-03-44, US-05-04-web C1) |
| PR-6 | B | Accessibility panel on the history table; Tab through a row; arrows | named "Progress History", column headers, the date as row header; no panel: `not run`; no row stop, arrows do not move between cells (NFR-005 Tables) |
| PR-7 | C | Count, Load more failure, Try again | `goal-progress-history.spec.tsx` "adds rows 11-14, reads "Showing 14 of 14" in the same status, and removes Load more (AC-2)", "shows the failure line and Try again when Load more fails, keeping rows and count (AC-2)", "repeats the read on Try again and then shows the rows (AC-4)" |
| PR-8 | B | Enter on Update Progress | dialog opens, URL unchanged, focus on the slider with the ring. Smoke |
| PR-9 | B | Tab, then Shift+Tab repeatedly | slider, field, Note, Cancel, Save Progress (looks disabled at 70%, still a stop, the hint line shown), X, slider; reverse on Shift+Tab; page behind unreachable; ring on slider and buttons, field border on field and Note. Smoke |
| PR-10 | B | Slider: Right, Up, Left, Down, Home, End | ±1 per key, Home 0, End 100; the field follows each; Save Progress enabled off 70, disabled again at 70 (PRG-AC-04) |
| PR-11 | B | Field: type 45; then `abc`, Tab to Save Progress; then 70 | 45: slider at 45; `abc`: the percent error under the field, slider kept at 45, focused Save Progress looks disabled; 70: hint line, Save disabled (US-05-06-web M10) |
| PR-12 | B | Enter in slider, field, Note | slider → field → Note, never saves; a new line in the Note (also `update-progress-dialog.spec.tsx` "moves from the slider to the field and from the field to the Note and never saves", "adds a new line in the Note and does not save"); D37 half `n/a`: the Note is last (as CA-5) |
| PR-13 | B | Each run starts at 70. (1) Changed, Ctrl+Enter from the slider; if it saved, save 70 back, else Esc, Discard Changes. (2) Changed, Tab to the Note, Cmd+Enter; save 70 back. (3) Unchanged at 70: Ctrl+Enter, then Cmd+Enter from the slider; Esc | (1), (2) each saves 71 once, closed, no toast, focus on Update Progress; G-Progress back at 70 after each. (3) nothing is sent: dialog open, still 70, the "Showing X of Y" total unchanged; Esc closes with no question. A Firefox Ctrl+Enter miss in (1) is listed under F-6 (FR-051) |
| PR-14 | B | Untouched: Esc. Changed: Esc; Tab; Stay on Page; X; Discard Changes | untouched: closed, focus on Update Progress (smoke). Changed: Unsaved Changes, focus on Stay on Page, Tab loops inside; Stay: back in the form, values kept; X asks again; Discard: closed, nothing saved, focus on Update Progress (FR-050, D35) |
| PR-15 | B | Changed: Cancel; then Note "x" only: Cancel | closed with no question both times, nothing saved, focus on Update Progress (FR-050 Cancel) |
| PR-16 | B | Changed: leave by a sidebar link, Stay; browser Back, Stay; Cmd+R, Cmd+W | Unsaved Changes for the link and Back, Stay keeps the dialog and values; Cmd+R, Cmd+W: the browser's own confirmation (FR-050) |
| PR-17 | B | Stale: tab A dialog; tab B dialog, save 75; tab A 80, Enter on Save Progress; Enter on Reload Current Progress; then 70, save | warning with 75%, 70% struck through and Outdated; focus on Reload with the ring; Tab loop: Cancel, Save Progress (looks disabled), X, Note, Reload, slider and field skipped; after Reload focus on the slider, 75 everywhere, Note kept, Save disabled until another value; save-back closes the dialog (§3.3) |
| PR-18 | C | Stale and locked texts, disabled controls, Ctrl+Enter | `update-progress-states.spec.tsx` "shows the warning with the re-read percentage, the outdated value and disabled controls", "sends nothing for Ctrl+Enter or Enter while stale, and the Note stays editable", "shows one warning, disabled fields, a read-only Note and Close only for %s", "Ctrl+Enter from the locked Note sends nothing" |
| PR-19 | B | Locked: tab A dialog, 80, Note `Locked-copy`; tab B Archive G-Progress; tab A Save Progress; type in the Note; Cmd+A, Cmd+C; Cmd+Space, Cmd+V, Esc (Spotlight closes, focus back on the Note); Tab to Close, Enter; Restore Goal | one warning, focus on Close; Tab: X, Note, Close; typing changes nothing; copied yes / no (record); after Close: G-Progress archived, no Update Progress, focus on `h1`; Restore: Active at 70 |
| PR-20 | B | (1) As PR-17 to stale (tab B 75, tab A 80); Back, Stay. (2) Chrome, Firefox: throttle on; Enter on Reload Current Progress; Back while it shows Reloading, Stay while it still does; throttle off. (3) Chrome, Firefox: tab B dialog, save 76; tab A 80, throttle on, Enter on Save Progress; Back while it shows its spinner (the save or its re-read, the same result), Stay while it still does; throttle off. (4) Cancel; Back once; Cmd+] back to Goal Details, save 70 back; close tab B | a question each time. (1) after Stay still stale, values kept. (2) after Stay the Reload runs again and ends reloaded: focus on the slider, 75 everywhere (or locked). (3) after Stay the re-read runs again and ends stale with 76% and focus on Reload (or locked). (4) Cancel closes with no question; one Back leaves Goal Details. Safari: (2), (3) `n/a` (no throttle), (1), (4) run (US-05-03-web AC-5) |
| PR-21 | B | Chrome, Firefox: Offline; changed, Save Progress; online; Cancel; Back once | the failure Banner ("Couldn't save the progress. Try again."), input kept; Cancel closes with no question; one Back leaves Goal Details (no extra entry). Safari `n/a` (§4 Offline) |
| PR-22 | B | 320 px, `en` then `uk`: G-Progress Goal Details; Tab through; Load more | no horizontal page scroll; Update Progress full width; Change under Progress, Note under the date; Update Progress and Load more reached; after the last page the ring on the row header |
| PR-23 | B | 320 px, `en` then `uk`: the dialog default, `abc`, at 70, stale (PR-17 steps), locked (PR-19 steps, Restore after) | no horizontal page scroll in each; the percent error and the hint line wrap; every control reachable by Tab |

### Deferred rows (each a PR row; screenshot asks → words, C6)

| Source | Check | Row |
| --- | --- | --- |
| US-05-02-web AC-1–5 | ring on slider and field; Tab path and Shift+Tab; arrows; Enter walk; Ctrl/Cmd+Enter; 320 px button and dialog | PR-8, PR-9, PR-10, PR-12, PR-13, PR-22, PR-23 |
| US-05-04-web AC-6 | 320 px Goal Details, no scroll, Change and Note placement, Load more → row header ring, `uk` | PR-22 (PR-5 at 1280) |
| US-05-06-web M10 | Save Progress by Tab, disabled look unchanged / `abc`, enabled when different | PR-9, PR-10, PR-11 |
| US-05-06-web M10 320 | `abc` and opening value at 320 px | PR-23 |
| US-05-03-web AC-4, 5 | focus on Reload, then on the slider | PR-17 |
| US-05-03-web AC-3, 4 | locked focus on Close, `h1` after Close, no Update Progress, Note copy | PR-19 |
| US-05-03-web AC-5 | Back in stale, during Reload and re-read; one Back leaves, also after Cancel following `saveFailed` | PR-20, PR-21 (Safari `n/a`, §4 Offline) |
| US-05-03-web AC-3 320 | locked and stale at 320 px | PR-23 |

### Per AC

| AC | Proof | Evidence |
| --- | --- | --- |
| AC-1 | `grep -n "^### PR - Progress" docs/runbooks/keyboard-verification.md`; rows PR-1 to PR-21 present with the texts above; Deferred rows table all mapped | reviewer reads the diff |
| AC-2 | PR-22, PR-23 rows and the §4 / §6 item 5 lines present; owner runs them per locale | PR-22 / PR-23 lines per column and locale |
| AC-3 | the owner's pass in Chrome, Firefox, Safari-on (PR, GD and CG re-runs), Safari-default (PR-8, PR-9, PR-14) | `implementation.md` header, group lines with observations, Not met / Not run lists |
| AC-4 | P-4, P-15, P-16 and the save-back paragraph present; no `pnpm db:psql` in a new row | reviewer reads the diff; owner confirms P-15 / P-16 expected texts |

## Sources covered

NFR-005 (requirement, Forms, Dialogs, Tables, Browsers) → PR-1–PR-21, AC-3; D39 → three browsers;
NFR-006, D33, Mobile gate, README Mobile → PR-22, PR-23; FR-050, D35 → PR-14–PR-16, PR-20; FR-051,
D37 → PR-12, PR-13; FR-049 → PR-4, PR-13; FR-045 → §4 language menu; BR-010, §3.1 → P-4, PR-2;
BR-003 → tab B rule; PRG-AC-03, 04, 20, §2.2, §3.2 → PR-1, PR-3, PR-5, PR-10, PR-11; §3.3, README
Conflict → PR-17, PR-19; D-05-06 → whole story; D-05-09, D-05-11 → save-back rule; README Goal
Details, Progress History, Empty history, Update Progress dialog → PR-1–PR-5, PR-9, PR-22; README
Dialogs, Forms (Enter) → PR-9, PR-12, PR-14; the four deferred-check sets → Deferred rows.

## Open points

- GD-1 said the Project text is not a Tab stop; the Details card renders a `GuardedLink` since
  US-03-02-web, so the re-stated GD-1 and CG-1 list it as a stop. If the owner sees otherwise it is
  a `not met`, not a runbook edit.
- The X close control comes first in the dialog DOM (`FormDialogContent`), so the loop after Save
  Progress passes X before the slider; PR-9, PR-17, PR-19 state it.
- C3 named "stop the api process" for Safari's `saveFailed`; the code cannot show the Banner that
  way (§4 Offline), so PR-21 is `n/a` in Safari, as C3 does for Safari's timed parts. Owner:
  confirm at approval.
- G-Progress and the G-Empty Goals lengthen Alpha's Goal lists and Goal selects. Rows that keep
  their results are not re-run; a later re-run may see a longer list or a select search field.
  Owner: accept at approval, or name the rows to re-check.

## Feedback addressed

- F1: "changed" is one step off the opening value; PR-13 runs (1)-(3) each start at 70, a save is
  followed by a save-back, the no-send run uses Ctrl+Enter and Cmd+Enter at the opening value.
- F2: PR-20 split into (1)-(4), each with its setup (throttle, tab B's 76); Stay during Reload ends
  reloaded (focus on the slider) or locked; during the save re-read, stale with 76% or locked.
- F3: PR-21 Safari `n/a` with the reason; §4 Offline line, §6 template and Deferred rows match.
- F4: Failure lists the rows that use G-Progress.
- F5: Open point for the owner. F6: unchanged, already an Open point.
