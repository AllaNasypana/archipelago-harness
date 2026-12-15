---
artifact_type: specification
story: US-05-10-ops
layer: ops
version: 3
status: APPROVED
updated_at: 2026-12-13T18:12:24Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-05/US-05-10-ops/story.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-10-ops/context.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-10-ops/clarification.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-09-web/spec.md, version: 4 }
feedback:
  - { at: 2026-12-13T18:07:18Z, from: HUMAN_SPEC_APPROVAL, comment: 'виправити всі зауваження' }
  - { at: 2026-12-13T18:11:36Z, from: SPEC_REVIEW, key: changes_required }
---

# US-05-10-ops — Re-run the keyboard rows of the Progress slider

## Summary

US-05-09-web gave the Update Progress slider one token-drawn look and the 9a `focus-ring`, and
fix `c0bbf48` placed the same-value hint in reserved room. This story restates the seven PR rows
of the keyboard runbook that those changes touch, adds PR-24 (the slider's look compared across
Chrome, Firefox and Safari), and records the owner's re-run of those eight rows. That closes or
keeps defect D-2 (D-05-12). No app code changes.

## Acceptance criteria

- **AC-1** Given `docs/runbooks/keyboard-verification.md`, then PR-8, PR-9, PR-10, PR-11, PR-17,
  PR-19 and PR-23 carry the expected texts of Verification → Rows, PR-24 is added after PR-23,
  the runbook edits of Design → Scope are made, and every deferred check of US-05-09-web maps to
  one of these rows (Verification → Mapping). _(story AC-1; NFR-005, NFR-007; D-05-12, D-05-13;
  C1, C2, C3)_
- **AC-2** Given those rows, then the owner runs all eight in Chrome, Firefox and Safari-on, and
  PR-8 and PR-9 in Safari-default with plain Tab, then Option+Tab. `implementation.md` →
  "Re-run (US-05-10-ops)" holds the results by exception in words (Verification → Results). It
  names D-2 as closed or still `not met` and names the rows that keep their US-05-07-ops results.
  _(story AC-2; NFR-005 Browsers; D39; D-05-06 placement, as US-05-07-ops; `infra/AGENTS.md` → Recorded pass; R7, R11, R12)_
- **AC-3** Given the dialog at 320 px in `en` and `uk` (PR-23), then no state shows a horizontal
  page scroll. The bar spans the slider. At 70 the same-value hint fits its reserved room under
  the field and covers neither the Note nor any control. _(story AC-3; NFR-006, D33; epic mobile
  gate; README Foundations → Mobile; C1)_
- **AC-4** Given a row that differs, then it is recorded as `not met` with its defect and owning
  layer on the Not met list, and becomes a story by backlog amend, not a fix here. A hint that
  shifts the form or overlaps something is `not met`, layer `web` (C1). A Firefox Ctrl+Enter miss
  is listed under F-6. _(story AC-4; D-03-47; `infra/AGENTS.md` → Manual verification)_

## Out of scope

- Re-running PR-2, PR-4, PR-12, PR-13, PR-14 and PR-20 (2). They keep their US-05-07-ops results
  (C3).
- Re-running PR-5 and PR-22 (US-05-04-web AC-6) and PR-20 (US-05-03-web AC-5). They keep their
  US-05-07-ops results (R8).
- Any fix: of D-2 if it stays, of the hint layout, of D-3 / F-6 (D-05-12, D-03-47, AC-4).
- Screenshots asked for by the deferred rows of US-05-09-web. Evidence is in words (runbook §1
  "No screenshot"; R4).
- Dragging the slider and pointer use. Values are typed or set by keys. A pointer only rests on
  the disabled slider to show the cursor, with no click (R6).
- §3.2 "invalid typed values such as `105`": no re-run row types 105. In jsdom,
  `update-progress-dialog.spec.tsx` "moves the slider for a valid typed value and keeps the last
  valid value for invalid text" keeps the slider at 10 for `101`, and "shows the error under the
  field for %j, …" shows the error for `105`. PR-11's `abc` step shows the rule in the browser.
- Design README "native range slider (accent color …)": D-05-13 wins. The rows expect its look
  (context Drift). Updating `docs/design/` is left to the owner.
- A new Goal or Event beyond the rows' own saves and save-backs (story Notes; runbook §3).

## Design — ops

### Scope

- `docs/runbooks/keyboard-verification.md` header: Rules list adds D-05-12 and D-05-13 after
  D-05-11. Story sentence adds "US-05-10-ops re-checks the Update Progress slider rows after
  US-05-09-web and fix `c0bbf48`".
- §1: new paragraph "Scope of the US-05-10-ops pass" after the US-05-07-ops one. It re-runs PR-8
  to PR-11, PR-17, PR-19 and PR-23 and runs the new row PR-24 (table "Re-run (US-05-10-ops)").
  Safari-default runs the PR-8 and PR-9 smoke rows. Every other row and run keeps the 2026-12-12
  to 2026-12-13 results of US-05-07-ops (build `fcaf96c`) and the earlier results the paragraphs
  above name. The smoke list is unchanged.
- §4 Visible focus: add that the New progress slider shows the 2px ring with a 1px gap around its
  24 px box (D-05-13); the percent field keeps the field border.
- §5 PR: PR-8, PR-9, PR-10, PR-11, PR-17, PR-19, PR-23 restated; PR-24 added after PR-23 with
  Mark `B` and Width 1280 in its own cells (Verification → Rows). Every other PR row stays word
  for word.
- §5: new table "Re-run (US-05-10-ops)" after the US-05-07-ops table (Verification → Re-run
  table).
- §6 item 2: a US-05-10-ops paragraph after the US-05-07-ops one (Verification → Results).
- `docs/stories/epic-05/US-05-10-ops/implementation.md`: the empty results template under
  "Re-run (US-05-10-ops)", then the owner's results.

Environments: local only (S-1: dev server over HTTPS, local database). There are no CI or
production changes and no app code, schema or migration changes (`infra/AGENTS.md` → Scope).

### Steps

1. IMPLEMENTATION edits the runbook as listed in Scope, writes the empty template into
   `implementation.md`, and returns `NEEDS_HUMAN`, listing the observations to report.
2. Owner: S-1 to S-4 on build `c0bbf48` or later (A1). Note the date, the exact browser versions
   and the build commit. Reuse the account and the US-05-07-ops data: G-Progress at 70 (P-15),
   with no new Goal and no `-2` names, because PR-3 and PR-4 are not re-run.
3. Owner: in Chrome, Firefox and Safari-on run PR-8, PR-9, PR-10, PR-11, PR-24 (1)–(4), PR-17
   (with PR-24 (5)), PR-19 (with PR-24 (6)) and PR-23 (`en`, then `uk`), in that order. Each
   column starts with G-Progress at 70. PR-17 ends by saving 70 back, and PR-19 by restoring the
   Goal (§3).
4. Owner: in Safari-default run PR-8 and PR-9 (Re-run table).
5. The owner reports by group in words, and IMPLEMENTATION records it (Results).

### Configuration

There are no variables or secrets. Each column needs two tabs of the same browser for PR-17 and
PR-19 (§3 "Tab B"). Safari's "Press Tab to highlight each item on a webpage" setting (S-3) is the
only switch.

### Failure

- A row that differs is `not met`, recorded with its defect and layer and turned into a story
  (AC-4). The pass goes on with the next row.
- A failed setup (S-1, P-15 data) makes the rows that depend on it `not run`, with the reason
  (§3).
- A row left mid-way: save 70 back on G-Progress, Restore it if archived (PR-19), then re-run the
  row. Events stay (D-05-09, D-05-11), and no expected text counts them.
- Rollback: the change is documentation only; revert the runbook edit. Nothing to undo in data
  beyond the save-backs.

### Verification

The checklist the owner runs. Every row below is Mark `B`, Width 1280, except PR-23 (Width 320);
the runbook row carries both in its own cells; G-Progress at 70; "dialog" is
Update Progress opened from the Progress section; "D-05-13 look" means: orange fill from the left
to the thumb, a light grey rest after it, an orange circle thumb centred on the bar, and the fill
end under the thumb.

#### Rows

| ID    | Action                                                                                                                                                                                                                                                                                      | Expected                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| PR-8  | Enter on Update Progress. Safari-default: reach Update Progress with Option+Tab (setup)                                                                                                                                                                                                     | dialog opens, URL unchanged, focus on the slider with the 2px ring (§4), D-05-13 look at 70. Safari-default: the ring is on the slider at open. Smoke                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| PR-9  | Tab, then Shift+Tab repeatedly. Safari-default: plain Tab round, then Option+Tab round                                                                                                                                                                                                      | slider, field, Note, Cancel, Save Progress (looks disabled at 70, still a stop, the hint line shown), X, slider; reverse on Shift+Tab; page behind unreachable; the ring on the slider whenever it has the focus, and on the buttons; field border on field and Note. Safari-default: record which key reached the slider and whether it showed the ring; a plain-Tab skip of a button is browser behaviour (§4). Smoke                                                                                                                                                                                              |
| PR-10 | Slider, from 70: Right, Up, Left, Down, Page Up, Page Down, Home, End (Fn+Up, Fn+Down, Fn+Left, Fn+Right on a Mac laptop)                                                                                                                                                                   | 71, 72, 71, 70, 80, 70, 0, 100; the field and the fill follow each key. Save Progress is enabled away from 70 and disabled at 70. The hint line appears at 70 and goes away from 70, and the slider, field, Note and buttons do not move when it does (PRG-AC-04; C1)                                                                                                                                                                                                                                                                                                                                                |
| PR-11 | Field: type 45; then 70; then 45; then `abc`, Tab to Save Progress; then 70                                                                                                                                                                                                                 | 45: slider and fill at 45. 70: hint line, Save disabled. 45: hint gone. Neither the hint's appearing nor its going moves the slider, field, Note or buttons. `abc`: the percent error under the field, slider and fill kept at 45, the focused Save Progress looks disabled. 70: error gone, hint line, Save disabled. The error's own appearing and going may move the form; that is not part of the C1 check (US-05-06-web M10)                                                                                                                                                                                    |
| PR-24 | (1) Dialog; Tab once to the field. (2) In the field select all and type 0, then 26, 50, 67, 100, observing after each. (3) Shift+Tab to the slider. (4) Tab to Cancel, Enter. (5) During PR-17, while stale. (6) During PR-19, while locked                                                 | (1) unfocused slider: D-05-13 look at 70, no ring. (2) D-05-13 look at each value: no fill at 0, the fill ending under the thumb at 100. (3) the 2px ring around the slider box, the look unchanged. (4) closed with no question, nothing saved, still 70, focus on Update Progress (as PR-15). (5), (6) slider and fill at 60% opacity, not-allowed cursor (PR-17, PR-19). Each column line says in words what it showed and whether it matches Chrome (C2)                                                                                                                                                         |
| PR-17 | Stale: tab A dialog; tab B dialog, save 75; tab A 80, Enter on Save Progress; Tab around the loop; point at the slider without clicking, then move the pointer off; Enter on Reload Current Progress; then 70, save                                                                         | warning with 75%, 70% struck through and Outdated; focus on Reload with the ring; Tab loop: Cancel, Save Progress (looks disabled), X, Note, Reload, slider and field skipped; slider and fill at 60%, not-allowed cursor, the focus not moved by the pointer; after Reload focus on the slider with the ring, 75 everywhere with the D-05-13 look, Note kept, the hint line shown in its reserved room with the slider, field and Note where they were (C1; the warning leaving moves Cancel and Save Progress up, not part of the C1 check), Save disabled until another value; save-back closes the dialog (§3.3) |
| PR-19 | Locked: tab A dialog, 80, Note `Locked-copy`; tab B Archive G-Progress; tab A Save Progress; Tab around; point at the slider without clicking, then move the pointer off; type in the Note; Cmd+A, Cmd+C; Cmd+Space, Cmd+V, Esc (focus back on the Note); Tab to Close, Enter; Restore Goal | one warning, focus on Close; Tab: X, Note, Close; slider and fill at 60%, not-allowed cursor, the focus not moved by the pointer; typing changes nothing; copied yes / no (record); after Close: G-Progress archived, no Update Progress, focus on `h1`; Restore: Active at 70                                                                                                                                                                                                                                                                                                                                       |
| PR-23 | 320 px, `en` then `uk`: the dialog default, `abc`, at 70, stale (PR-17 steps), locked (PR-19 steps, Restore after)                                                                                                                                                                          | no horizontal page scroll in each; the bar spans the slider; the percent error wraps; at 70 the hint line wraps inside its reserved room under the field and covers neither the Note nor any control, in both locales; every control reachable by Tab (AC-3; C1)                                                                                                                                                                                                                                                                                                                                                     |

PR-10 and PR-11 keep their original wording where it is unchanged (§1 "Columns", the PR group
preamble). The pointer steps of PR-17 and PR-19 come after their Tab rows, never before one
(`infra/AGENTS.md`; R6). PR-17's hint check after Reload (75 is the current value, so the hint
shows) extends C1 by the owner's spec-approval comment on spec-review F3; Results item 2 records it.
At that instant the stale warning (between the Note and the actions) leaves too, so only the
slider, field and Note, which sit above it, show whether the hint moved the form.

#### Re-run table (runbook §5 "Re-run (US-05-10-ops)")

Lead line: "The expected texts of the rows below are restated (D-05-12, D-05-13, fix `c0bbf48`);
PR-24 is new. A run not in the table keeps its earlier result."

| Group | Rows                                 | Chrome | Firefox | Safari-on | Safari-default                         |
| ----- | ------------------------------------ | ------ | ------- | --------- | -------------------------------------- |
| PR    | PR-8, PR-9                           | run    | run     | run       | smoke: plain Tab, then Option+Tab (R7) |
| PR    | PR-10, PR-11, PR-17, PR-19, PR-24    | run    | run     | run       | `n/a`                                  |
| PR    | PR-23 (`en`, `uk`; five states each) | run    | run     | run       | `n/a`                                  |

`n/a` reasons: Safari-default runs smoke rows only (D-03-09 (2)); PR-24's look does not depend on
the Tab setting (R9).

#### Mapping of the deferred checks

| Deferred check                                                           | Row                                                                           |
| ------------------------------------------------------------------------ | ----------------------------------------------------------------------------- |
| US-05-09-web AC-1, ring in Chrome, Firefox, Safari-on                    | PR-8, PR-9                                                                    |
| US-05-09-web AC-1, default Safari on Tab and Option+Tab                  | PR-8, PR-9 Safari-default                                                     |
| US-05-09-web AC-2, one look at 0, 26, 50, 67, 100                        | PR-24 (1)–(3)                                                                 |
| US-05-09-web AC-3, disabled look stale and locked                        | PR-17, PR-19, PR-24 (5), (6)                                                  |
| US-05-09-web AC-4, native keys                                           | PR-10                                                                         |
| US-05-09-web NFR-006, 320 px                                             | PR-23 (all three columns, both locales; R3)                                   |
| US-05-02-web AC-1–5: ring, Tab/Enter path, arrows, 320 px                | PR-8, PR-9, PR-10, PR-23 (Enter path: PR-12; Ctrl/Cmd+Enter: PR-13; kept, C3) |
| US-05-06-web M10, Save by Tab; 320 px                                    | PR-9, PR-11; PR-23                                                            |
| US-05-03-web AC-4, 5 stale and Reload focus; AC-3, 4 locked; AC-3 320 px | PR-17; PR-19; PR-23                                                           |
| US-05-03-web AC-5 Back during a re-read; US-05-04-web AC-6               | kept: PR-20; PR-5, PR-22 (R8)                                                 |

#### Results (`implementation.md` → "Re-run (US-05-10-ops)", by exception, in words)

The runbook §6 paragraph and the template say the same thing:

1. Header: check date; role `owner`; exact Chrome, Firefox and Safari versions; build commit
   (`c0bbf48` or later); dev-tools Tab stop seen yes / no.
2. One PR line per full column covering PR-8 to PR-11, PR-17 and PR-19. It says in words where
   the focus landed and whether the ring showed on the slider; whether the form moved when the
   hint came or went (PR-10, PR-11: slider, field, Note, buttons; PR-17 after Reload: slider,
   field and Note only, as the leaving warning moves the buttons); and whether the locked Note
   copied (PR-19).
3. A Safari-default line for PR-8 and PR-9: which key reached the slider, and whether the ring
   showed each time.
4. A PR-23 line per full column and locale: horizontal scroll yes / no; hint inside its room yes
   / no; covers the Note or a control yes / no; every control by Tab yes / no.
5. A PR-24 line per full column: the look at the opening value, at each typed value, when
   focused, and when disabled (with the cursor), each in words, plus whether it matches Chrome.
6. D-2: closed (ring on the slider in Safari-on and Safari-default in PR-8 and PR-9) or still
   `not met` (R11).
7. Not met list (ID, row, column, page and width, defect, layer) and Not run list (reason, who
   can run it). A Firefox Ctrl+Enter miss is listed under F-6.
8. Kept results: every other row and run keeps the US-05-07-ops results (2026-12-12 to
   2026-12-13, build `fcaf96c`) and the earlier results that runbook §1 names (R12).

A line without an observation is not evidence. A bare "met" fails (`infra/AGENTS.md` → Recorded
pass). No screenshot.

### Security

There are no permissions, secrets or production actions. The results contain no credential,
email, session value, hostname or UUID, and the Note text stays `Locked-copy` (runbook §1;
root §7). Nothing here needs the separate review of root §7 or §9.

## Open points

- PR-24 (1) adds "Tab once to the field" to C2's "as the dialog opens". The dialog's first focus
  is on the slider (`initialFocus="input[type=range]"`), so the look without focus needs the focus
  elsewhere. This is sequencing, not a new check.
- The `uk` hint ("Це поточний прогрес. Оберіть інше значення, щоб зберегти.") is longer than the
  `en` one. At 320 px it may need more than the two lines `pb-12` reserves. PR-23 is where this
  shows; an overlap is `not met`, layer `web` (C1).
- Promote point at acceptance: none expected; the re-run rule is already in `infra/AGENTS.md`.

## Feedback addressed

- **F1:** PR-17 now expects, after Reload, the hint line in its reserved room with the slider,
  field and Note where they were; Cancel and Save Progress moving up as the stale warning leaves
  is named as not part of the C1 check (as PR-11 words its error exception). The note under Rows
  says why, and Results item 2 names the parts checked per row (PR-17: slider, field, Note).
  Checked in `update-progress-form.tsx`: the warning `Banner` sits between the Note and
  `form-actions`; the Outdated badge (`text-xs` + `py-0.5`) is no taller than its `text-sm` line,
  and the `reloaded` status line is `sr-only`, so nothing above the slider moves at Reload.
- **F2 (non-blocking):** Results item 2 now asks the PR-19 part of the line to say whether the
  locked Note copied; the §6 paragraph and the template repeat the Results list (preface of
  Results), so they carry it too.
