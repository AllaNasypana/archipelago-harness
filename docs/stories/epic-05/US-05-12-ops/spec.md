---
artifact_type: specification
story: US-05-12-ops
layer: ops
version: 1
status: APPROVED
updated_at: 2026-12-13T21:27:43Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-05/US-05-12-ops/story.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-12-ops/context.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-12-ops/clarification.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-11-web/spec.md, version: 1 }
---

# US-05-12-ops — Re-run the disabled-slider rows of the Progress pass

## Summary

US-05-11-web (`0dcdc5a`) keeps the focus where it is when the pointer presses the disabled slider or
% field, and gives the disabled slider a solid grey thumb (D-05-14). Those were defects D-4 and D-5
of US-05-10-ops. This story restates the keyboard-runbook rows that check them (PR-17, PR-19,
PR-24 (5), (6)) and writes D-05-15 into runbook §4. It also records the owner's re-run in Chrome,
Firefox and Safari-on, plus PR-9 in default Safari. No app code changes.

## Acceptance criteria

- **AC-1** Given `docs/runbooks/keyboard-verification.md`, then PR-17, PR-19 and PR-24 (5), (6)
  carry the texts of Verification → Rows. In PR-17 and PR-19 the focus and its ring stay on Reload
  Current Progress / Close while the pointer moves over, or presses on, the thumb, the track and
  the % field. PR-17, PR-19 and PR-24 (5), (6) expect the D-05-14 disabled look, with no fill
  showing through the thumb. Every US-05-11-web deferred check maps to one of these rows
  (Verification → Mapping), and the runbook edits of Design → Scope are made. _(story AC-1;
  NFR-005 incl. Dialogs, NFR-007; FR-026; PRG-AC-04; epic §3.3 stale, after reload; README →
  EPIC-05 → Conflict, Conflict (locked); D-05-13 as amended, D-05-14; R1 to R5)_
- **AC-2** Given those rows, then the owner runs PR-17 (with PR-24 (5)) and PR-19 (with PR-24 (6))
  in Chrome, Firefox and Safari-on. In default Safari the owner repeats PR-9 (plain Tab, then
  Option+Tab) against the §4 text of AC-3. PR-8 and PR-23 are not re-run. `implementation.md` →
  "Re-run (US-05-12-ops)" holds the results by exception, in words (Verification → Results). It
  states whether defects D-4 and D-5 of US-05-10-ops are closed, and names the rows that keep
  earlier results, PR-23 among them. _(story AC-2; NFR-005 Browsers; D-05-06; `infra/AGENTS.md` →
  Recorded pass; C1, C2, A1; R6, R7, R9, R11)_
- **AC-3** Given D-05-15, then runbook §4 states:
  - in default Safari's Update Progress dialog, plain Tab goes from the slider to the field and the
    Note, then stops, and that is Safari's own setting: no entry, no web work;
  - in default Safari the slider's ring is proven by PR-8 (at open) and by PR-9 with Option+Tab;
  - in Safari-on it is proven by PR-8 and PR-9.

  _(story AC-3; NFR-005 Browsers; D-05-15)_

- **AC-4** Given a row that differs, then it is recorded as `not met`, with its defect, a
  pass-local ID `X-<n>` and its owning layer, on the Not met list. It becomes a story by a backlog
  amend and is not fixed here. A default-Safari PR-9 observation that differs from the D-05-15
  text is `not met` the same way. A Firefox Ctrl+Enter miss stays under F-6. _(story AC-4 and
  Notes; D-03-47; `infra/AGENTS.md` → Manual verification; A2, R10, R12)_

## Out of scope

- PR-23 and every 320 px check, in `en` or `uk`. PR-23 keeps its US-05-10-ops result (build
  `c0bbf48`). The owner accepts that the new % field wrapper is not seen at 320 px in this pass
  (C1). This also covers NFR-006, the epic's mobile gate, README Foundations → Mobile, and
  US-05-03-web AC-3 (320 px).
- PR-8 in every column, Safari-default included. Its expected text is unchanged, so A1 does not
  apply.
- PR-9 in the full columns, PR-10, PR-11 and PR-24 (1) to (4). The enabled slider is unchanged
  (US-05-11-web AC-3; R6).
- Every other PR row, and every other group. They keep their recorded results (Verification →
  Kept results).
- Screenshots, although the deferred rows ask for them. The evidence is in words (runbook §1 "No
  screenshot"; R8).
- App code, and any fix of a defect found (AC-4). A hover-only cause of the focus move is not
  sought (US-05-11-web C2): the row only records what the pointer did.
- README "native range slider (accent color …)" and "mockup first": D-05-13 and D-05-14 win. The
  owner updates `docs/design/` outside the workflow (context → Drift).
- A new Goal or Event beyond the rows' own saves and save-backs (story Notes; runbook §3; R13).

## Design — ops

### Scope

Only `docs/runbooks/keyboard-verification.md` and this story's `implementation.md` change.

| Runbook place     | Edit                                                                                                |
| ----------------- | --------------------------------------------------------------------------------------------------- |
| Header Rules list | add D-05-14, D-05-15 after D-05-13                                                                  |
| Header story text | add "US-05-12-ops re-checks the disabled-slider rows after US-05-11-web and writes D-05-15 into §4" |
| §1                | new paragraph "Scope of the US-05-12-ops pass" after the US-05-10-ops one (text below)              |
| §4 Safari bullet  | after "…a control Option+Tab does not reach is `not met`." add the AC-3 sentences                   |
| §5 PR preamble    | after the "D-05-13 look" definition add the "D-05-14 disabled look" definition (Verification)       |
| §5 PR-9           | only its Safari-default sentence changes (Rows)                                                     |
| §5 PR-17, PR-19   | restated (Rows)                                                                                     |
| §5 PR-24          | only the "(5), (6)" expected clause changes (Rows)                                                  |
| §5 Re-run table   | new "Re-run (US-05-12-ops)" after the US-05-10-ops table (Verification)                             |
| §6 item 2         | a US-05-12-ops paragraph after the US-05-10-ops one; it repeats Verification → Results              |

Every other PR row stays word for word. PR-20 (1) uses "As PR-17 to stale" and PR-23 uses
"PR-17 steps" and "PR-19 steps". Both mean only the steps that reach the stale or the locked
dialog, and those steps stay word for word. The restated rows add their new steps after the Tab
loop, so no PR-20 or PR-23 run changes.

§1 paragraph "**Scope of the US-05-12-ops pass.**", one prose paragraph as the earlier ones, says:

- It re-runs PR-17 and PR-19, with PR-24 (5) and (6), after US-05-11-web (table "Re-run
  (US-05-12-ops)").
- Safari-default re-runs the PR-9 smoke row against §4 (D-05-15).
- PR-8, PR-9 in the full columns, PR-10, PR-11, PR-23 and PR-24 (1) to (4) keep the 2026-12-13
  results of US-05-10-ops (build `c0bbf48`). The Safari-default run of PR-8 keeps them too.
- Every other row and run keeps the results the paragraphs above name.
- The smoke list is unchanged.

`implementation.md`: the empty Results template under "Re-run (US-05-12-ops)", then the owner's
results.

Environments: local only (S-1: dev server over HTTPS, local database). No CI, production, app
code, schema or migration change (`infra/AGENTS.md` → Scope).

### Steps

1. IMPLEMENTATION makes the Scope edits, writes the empty template into `implementation.md` and
   returns `NEEDS_HUMAN`, listing the observations to report (Results).
2. Owner: S-1 to S-4 on build `0dcdc5a` or later (R9). Note the date, the exact browser versions
   and the build commit. Reuse the account and data: G-Progress at 70 (P-15), tab B (§3). No new
   Goal and no `-2` names.
3. Owner, in Chrome, Firefox and Safari-on, in that order:
   - PR-17 with PR-24 (5), ending with the save-back to 70.
   - Reach Goal Details by keyboard again (§4), because PR-17 used the pointer.
   - PR-19 with PR-24 (6), ending with Restore.
4. Owner: in Safari-default, PR-9 (S-3 off), reaching the dialog as PR-8's Safari-default setup.
5. The owner reports per group in words. IMPLEMENTATION records it under "Owner attestation"
   (Results).

### Configuration

No variables or secrets. PR-17 and PR-19 need two tabs of the same browser (§3 "Tab B"). Safari's
"Press Tab to highlight each item on a webpage" (S-3) is the only switch.

### Failure

- A row that differs: `not met` (AC-4); the pass goes on with the next row.
- A failed setup (S-1, P-15): its rows are `not run`, with the reason (§3).
- A row left midway: save 70 back on G-Progress, Restore it if it was archived, then re-run the row.
  Events stay (D-05-09, D-05-11), and no expected text counts them.
- Rollback: documentation only, so revert the runbook edit. The save-backs are the only data to undo.

### Verification

The checklist the owner runs. The rows keep Mark `B`, Width 1280, G-Progress at 70 and the PR
preamble's "dialog" and "changed".

**"D-05-14 disabled look"** (preamble, beside the D-05-13 look; D-05-13 as amended, D-05-14):

- the thumb is a solid grey circle in the field border's grey, with no orange strip showing
  through it;
- the orange fill up to the thumb is dimmed to 60%, and the rest after it is light grey;
- the % field is at 60%.

#### Rows

- **PR-9**: the Action is unchanged. Expected: the full-column text is unchanged. The
  Safari-default sentence becomes:

  > Safari-default: plain Tab round from the slider reaches the field and the Note, then stops (§4,
  > D-05-15); record where the focus is after the next plain Tab and that the page behind is not
  > reached; Option+Tab round reaches slider, field, Note, Cancel, Save Progress, X with the ring on
  > the slider and the buttons. Smoke

- **PR-17**
  - Action: "Stale: tab A dialog; tab B dialog, save 75; tab A 80, Enter on Save Progress; Tab
    around the loop back to Reload; move the pointer over the slider and the % field, then off;
    press and release on the thumb, on the track, on the field; Tab around the loop again; Enter on
    Reload Current Progress; press and drag the slider; Tab to the field, Shift+Tab back; then 70,
    save".
  - Expected:
    - warning with 75%, 70% struck through and Outdated; focus on Reload with the ring;
    - Tab loop: Cancel, Save Progress (looks disabled), X, Note, Reload, with the slider and the
      field skipped;
    - the D-05-14 disabled look at 80; the not-allowed cursor over the slider and the field;
    - after the pointer moves and after each press, the focus and its ring stay on Reload; the
      second Tab loop is the same, with both skipped;
    - after Reload, the focus is on the slider with the ring, 75 everywhere with the D-05-13 look,
      and the Note is kept;
    - the hint line shows in its reserved room, with the slider, field and Note where they were (C1;
      the leaving warning moves Cancel and Save Progress up, which is not part of the C1 check);
    - Save stays disabled until another value;
    - the press and drag move the thumb, the field and the fill together (D-05-13 look, PRG-AC-04);
    - back on the slider after Shift+Tab: the ring;
    - the save-back closes the dialog (§3.3).
- **PR-19**
  - Action: "Locked: tab A dialog, 80, Note `Locked-copy`; tab B Archive G-Progress; tab A Save
    Progress; Tab around back to Close; move the pointer over the slider and the % field, then off;
    press and release on the thumb, on the track, on the field; Tab around again; type in the Note;
    Cmd+A, Cmd+C; Cmd+Space, Cmd+V, Esc (Spotlight closes, focus back on the Note); Tab to Close,
    Enter; Restore Goal".
  - Expected:
    - one warning, focus on Close; Tab: X, Note, Close;
    - the D-05-14 disabled look; the not-allowed cursor over the slider and the field;
    - after the pointer moves and after each press, the focus and its ring stay on Close; the second
      Tab round is the same;
    - typing changes nothing; copied yes / no (record);
    - after Close: G-Progress archived, no Update Progress, focus on `h1`;
    - Restore: Active at 70.
- **PR-24**: Action unchanged. Expected: "(5), (6)" becomes "(5), (6) the D-05-14 disabled look
  and the not-allowed cursor (PR-17, PR-19)". The rest is word for word, including the C2 clause
  "whether it matches Chrome".

The pointer steps come after each row's Tab loop and never before a Tab row (`infra/AGENTS.md` →
Manual verification; R4). The hint check at 75 comes before the drag, which changes the value. The
ring is expected after Shift+Tab, not after the press: a mouse press may not show `:focus-visible`.

#### Re-run table (runbook §5 "Re-run (US-05-12-ops)")

Lead line: "The expected texts of the rows below are restated (D-05-14, D-05-15, US-05-11-web). A
run not in the table keeps its earlier result."

| Group | Rows                                           | Chrome              | Firefox             | Safari-on           | Safari-default                    |
| ----- | ---------------------------------------------- | ------------------- | ------------------- | ------------------- | --------------------------------- |
| PR    | PR-17 (with PR-24 (5)), PR-19 (with PR-24 (6)) | run                 | run                 | run                 | `n/a`                             |
| PR    | PR-9                                           | kept (US-05-10-ops) | kept (US-05-10-ops) | kept (US-05-10-ops) | smoke: plain Tab, then Option+Tab |

`n/a` reasons: Safari-default runs smoke rows only (D-03-09 (2)), and neither the disabled look
nor the pointer depends on the Tab setting (R7). PR-9 in the full columns is kept: its expected text
there did not change.

#### Mapping of the deferred checks

| Deferred check                                        | Row / result                                                           |
| ----------------------------------------------------- | ---------------------------------------------------------------------- |
| US-05-11-web AC-1 stale                               | PR-17                                                                  |
| US-05-11-web AC-1 locked                              | PR-19                                                                  |
| US-05-11-web AC-2 disabled look                       | PR-24 (5) during PR-17, (6) during PR-19                               |
| US-05-11-web AC-3 enabled after Reload                | PR-17 after Reload                                                     |
| US-05-09-web AC-3 (60% slider)                        | superseded by the rows above (D-05-14; R5)                             |
| US-05-09-web AC-1 default Safari                      | PR-9 Safari-default re-run; PR-8 kept (US-05-10-ops)                   |
| US-05-09-web AC-1 three browsers, AC-2, AC-4, NFR-006 | kept: PR-8 to PR-10, PR-24 (1) to (3), PR-23 (US-05-10-ops)            |
| US-05-06-web M10 (Save by Tab; 320 px)                | kept: PR-9, PR-11; PR-23 (US-05-10-ops)                                |
| US-05-03-web AC-4, 5; AC-3, 4 (stale, locked focus)   | PR-17, PR-19 (re-run here)                                             |
| US-05-03-web AC-5 (Back), AC-3 (320 px)               | kept: PR-20 (US-05-07-ops); PR-23 (US-05-10-ops)                       |
| US-05-02-web AC-1–5                                   | kept: PR-8 to PR-10, PR-23 (US-05-10-ops); PR-12, PR-13 (US-05-07-ops) |
| US-05-04-web AC-6                                     | kept: PR-5, PR-22 (US-05-07-ops)                                       |

#### Kept results

- US-05-10-ops (2026-12-13, build `c0bbf48`): PR-8 (Safari-default included), PR-9 in the full
  columns, PR-10, PR-11, PR-23 and PR-24 (1) to (4).
- US-05-07-ops (2026-12-12 to 2026-12-13, build `fcaf96c`): every other PR row and the GD and CG
  re-runs.
- Every other group keeps the earlier results runbook §1 names.

#### Results (`implementation.md` → "Re-run (US-05-12-ops)", by exception, in words)

The runbook §6 paragraph and the template say the same:

1. Header: the check date; role `owner`; the exact Chrome, Firefox and Safari versions; the build
   commit (`0dcdc5a` or later); dev-tools Tab stop seen yes / no.
2. One PR-17 line per full column, in words:
   - where the focus was after the pointer moved and after each press (thumb, track, field), and
     whether its ring stayed;
   - the cursor over the slider and the field, and whether the second Tab loop skipped both;
   - the disabled look: the thumb's colour, strip yes / no, the fill, the field;
   - after Reload: the focus, whether the hint moved the slider, field or Note, whether the press
     and drag moved the thumb, field and fill, and whether the ring showed after Shift+Tab.
3. One PR-19 line per full column: the same pointer, press, cursor and look parts, focus on Close;
   whether the locked Note copied.
4. A Safari-default PR-9 line: what plain Tab reached, where it stopped and where the focus went
   on the next plain Tab (page behind reached yes / no); what Option+Tab reached; ring on the slider
   and the buttons yes / no.
5. Defect D-4 of US-05-10-ops is closed when, in all three columns, the focus and its ring stay on
   Reload / Close through the moves and presses of PR-17 and PR-19. Defect D-5 is closed when
   PR-24 (5), (6) show the solid grey thumb with no strip. Otherwise each stays `not met` (R11). Name
   them as US-05-10-ops defects, not the group D rows of the same IDs.
6. Not met list: ID `X-<n>` (no checklist group uses `X`; R10), row, column, page and width, a
   one-line defect, the owning layer. A Firefox Ctrl+Enter miss goes under F-6. Not run list: the
   reason and who can run it.
7. Kept results as listed above, PR-23 among them (C1).

A line without an observation is not evidence, and a bare "met" fails (`infra/AGENTS.md` →
Recorded pass). No screenshot.

### Security

No permissions, secrets or production actions. The results hold no credential, email, session
value, hostname or UUID, and the Note text stays `Locked-copy` (runbook §1; root §7). Nothing here
needs the separate review of root §7 or §9.

## Open points

- Plain Tab past the Note in default Safari: US-05-10-ops item 5 left it unreported whether the
  focus left the dialog. Results item 4 asks for it. If the page behind is reached, it is `not met`
  (NFR-005 Dialogs; A2). Focus that leaves the page for the browser's own controls is recorded as
  observed, and the owner judges it at the gate.
- `X-<n>` follows R10. The owner may veto it at the spec gate.
- Promote point at acceptance: none expected, since the re-run rule is already in `infra/AGENTS.md`.
