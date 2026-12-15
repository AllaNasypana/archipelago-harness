---
artifact_type: clarification
story: US-05-07-ops
layer: ops
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-12T20:38:05Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-05/US-05-07-ops/story.md, version: 2 }
---

# US-05-07-ops — Clarification

## Questions

### Q1 [scope] — The new group and the rows that re-run

- **Status:** answered
- **Answer:** "Yes, as recommended (Recommended)"
- **Decision:** C1 — one new group `PR - Progress`; GD-1 to GD-4, GD-10 to GD-12 and CG-1 are
  re-stated and re-run in every column; an empty-history row is added.
- **Question:** What is the new group, and which existing rows are re-run?
- **Why it matters:** The cards are now Details, Progress, Progress History, Contributions, so the
  Tab-through texts of GD-1 to GD-4 and GD-10 to GD-12 are incomplete and CG-1 is wrong (Update
  Progress and Load more now come before Add Contribution). GD-2 (G-Full) now has Mark as
  Completed and Update Progress. An Active Goal with no Events has two Update Progress stops.
- **Recommended:** One group `PR - Progress` (`P-` and `GP` are taken) with the Goal Details and
  dialog rows of story AC-1; the four deferred-check sets become rows of it. Re-run GD-1 to GD-4,
  GD-10 to GD-12 and CG-1 with "then the Progress section and Progress History controls" (precedent
  US-04-15-ops). Add an empty-history row: two stops, and after a save from the primary button the
  focus is on `h1`.

### Q2 [environments] — Preparing the Progress data

- **Status:** answered
- **Answer:** "Yes, as recommended (Recommended)"
- **Decision:** C2 — all Progress data is made through the UI, no SQL: "G-Progress" with 14 saves,
  one fresh "G-Empty-<column>" per column for the primary-button save, values saved back, the
  current week never finalized, no Finalized-marker row.
- **Question:** How is the Progress data prepared, now that Events cannot be removed?
- **Why it matters:** The history rows need more than 10 Events on one Goal; the empty-history row
  needs an eligible Goal with no Events. D-05-09 and D-05-11 make Events permanent, so "end in the
  starting state" cannot hold for history: every save adds an Event in every browser.
- **Recommended:** Reuse the local account. A P row creates Goal "G-Progress" in Alpha and gives it
  14 saves through Update Progress (no SQL); expected texts say "more than 10 Events, Load more
  shown" without a hard-coded count. The empty-history row splits in two: the Tab-only check (two
  stops) is reusable on a Goal with no Events; the save from the primary button with focus on `h1`
  needs one fresh Goal per column (P row "G-Empty-<column>"). A row that changes a Goal's progress
  saves the starting value back before the next browser. On a fresh account P-4's SQL is replaced
  by Update Progress to 100. Never finalize the current week; no Finalized-marker row.

### Q3 [manual] — Two-tab states and Back during a re-read

- **Status:** answered
- **Answer:** "Yes, as recommended (Recommended)"
- **Decision:** C3 — focus and Back rows are `B` in all three browsers; tab B is a second tab of
  the same browser; Chrome and Firefox throttle to hold the re-read, Safari's timed parts are `n/a`
  with the reason; locked by Archive in tab B, then restore; `saveFailed` by offline mode.
- **Question:** How are the two-tab states made, and how is Back during a re-read timed?
- **Why it matters:** Stale, Reload and locked need a second tab; "Back during the re-read" and
  "while Reloading" last only as long as a request.
- **Recommended:** These rows are `B` (focus on Reload, slider, Close and `h1`; the Back question;
  one Back leaving Goal Details) and run in all three browsers. Chrome and Firefox hold the re-read
  with DevTools throttling (Slow 3G); where Safari cannot throttle, the "during the re-read" parts
  are `n/a` with that reason and the stale-state Back is kept. Banner texts, disabled controls and
  Ctrl+Enter blocks are `C` rows citing `update-progress-states.spec.tsx`. Locked is made by
  Archive in tab B and restored afterwards. Tab B is a second tab of the same browser (BR-003).
  "Cancel following a `saveFailed`": browser offline mode (in Safari, stop the api process), Save
  Progress, then back online.

### Q4 [verification] — 320 px rows and locales

- **Status:** answered
- **Answer:** "Two rows, en and uk (Recommended)"
- **Decision:** C4 — two 320 px rows, each in `en` then `uk`: Goal Details with more than 10
  Events, and the dialog in its default, `abc`, opening-value, stale and locked states; runbook §4
  names them.
- **Question:** Which 320 px rows, in which locales?
- **Why it matters:** Runbook §4 says locale `en` and only CA-11 at 320 px; story AC-2 adds Goal
  Details with history and the dialog in `en` and `uk`; the deferred checks add dialog states.
- **Recommended:** Two rows at 320 px, each in `en` then `uk`. Row 1: Goal Details with more than
  10 Events (Update Progress full width, Change under Progress, Note under the date, Load more).
  Row 2: the dialog default, with `abc`, at the opening value, stale and locked. Expected: no
  horizontal page scroll, every control reachable by Tab. §4 is amended to name these rows.

### Q5 [manual] — Safari-default smoke rows

- **Status:** answered
- **Answer:** "Three rows (Recommended)"
- **Decision:** C5 — three smoke rows: Enter on Update Progress, the dialog focus loop, Esc
  returning the focus to Update Progress (16 → 19).
- **Question:** Which Progress rows join the Safari-default smoke list?
- **Why it matters:** Smoke rows are the only Safari-default coverage.
- **Recommended:** Three rows (CA precedent): Enter on Update Progress, the dialog focus loop, Esc
  returning the focus to Update Progress. The smoke list grows from 16 to 19.

### Q6 [verification] — Evidence for the deferred rows

- **Status:** answered
- **Answer:** "Observations in words (Recommended)"
- **Decision:** C6 — evidence is the owner's observation in words; no screenshot is taken or
  stored, the runbook rule wins over the deferred rows' wording.
- **Question:** What evidence do the deferred rows need? Four of them ask for screenshots.
- **Why it matters:** Runbook §1 and §6 say "No screenshot, no per-cell table"; infra/AGENTS.md
  asks for an observation per group line.
- **Recommended:** Observations in words (scroll yes/no, where the focus was, disabled look
  yes/no); no screenshots, because the runbook's rule wins.

## Decisions

- C1 (Q1): one new group `PR - Progress`; GD-1 to GD-4, GD-10 to GD-12 and CG-1 are re-stated
  ("then the Progress section and Progress History controls") and re-run in every column; an
  empty-history row is added (two Update Progress stops; focus on `h1` after a save from the
  primary button).
- C2 (Q2): Progress data is made through the UI only. "G-Progress" in Alpha gets 14 saves;
  expected texts say "more than 10 Events" without a count. The primary-button save uses one fresh
  "G-Empty-<column>" per column; the Tab-only empty check reuses one Goal. A row that changes
  progress saves the starting value back. On a fresh account P-4 uses Update Progress to 100
  instead of SQL. The current week is never finalized; no Finalized-marker row.
- C3 (Q3): stale, Reload, locked and Back rows are `B` in Chrome, Firefox and Safari-on; texts,
  disabled controls and Ctrl+Enter blocks are `C` citing `update-progress-states.spec.tsx`. Tab B
  is a second tab of the same browser. Chrome and Firefox throttle (Slow 3G); Safari's "during the
  re-read" parts are `n/a` with the reason. Locked: Archive in tab B, then restore. `saveFailed`:
  offline mode (Safari: stop the api process).
- C4 (Q4): two 320 px rows in `en` and `uk` (Goal Details with history; the dialog in five
  states); §4 is amended.
- C5 (Q5): three Safari-default smoke rows (16 → 19).
- C6 (Q6): evidence in words, no screenshots.

## Assumptions

- A1 (Q3): Safari has no usable request throttling for this pass; if the owner finds one, the
  timed parts are run instead of `n/a`.

## Out of scope

- Fixing any defect the pass finds (a `not met` becomes a web story by a backlog amend).
- A Finalized-marker row and any SQL-seeded Progress Event.
- Browser checks of ADR-021 (Proposed).

## Needs an ADR

- None.

## Spec checklist

`spec.md` must cover: the files changed (`docs/runbooks/keyboard-verification.md` only, no app
code); the `PR` group row by row with mark (`B` / `C` and the cited spec case), steps and expected
result, covering story AC-1 and every deferred row of US-05-02/03/04/06-web quoted in
`context.md`; the re-stated GD-1 to GD-4, GD-10 to GD-12 and CG-1 texts and their Re-run table;
the P rows (G-Progress, G-Empty-<column>, fresh-account P-4) and the save-back rule; the two-tab,
throttling, offline and Archive-restore steps with Safari's `n/a` parts; the two 320 px rows in
`en` and `uk` and the §4 amendment; the three smoke rows; §1 scope, §4 control names ("Load
more" as built) and the §6 results lines; the evidence rule (words, one observation per group);
rollback (revert the runbook commit; Events made by the pass stay); Verification as the checklist
the owner runs before `REVIEW`.

## Story changes

Edits to story.md, applied after confirmation:

- AC-1 changed to: Given `docs/runbooks/keyboard-verification.md`, then it has a group `PR -
  Progress` with rows for Goal Details (Update Progress, Mark as Completed at 100%, the history
  table, Load more and its focus, the empty history with its two Update Progress stops) and the
  Update Progress dialog (first focus, slider arrows and Home/End, numeric field, Enter moving on,
  Ctrl/Cmd+Enter, Esc and Unsaved Changes, Cancel, the focus back on the button or the page title,
  the stale state with Reload Current Progress, the locked state with Close, browser Back in those
  states); each row states the expected result, and every deferred check of US-05-02-web,
  US-05-03-web, US-05-04-web and US-05-06-web is one of these rows. _(NFR-005; FR-050, FR-051;
  D-05-06)_
- AC-2 changed to: Given the runbook, then it has two 320 px rows, each run in `en` and `uk`: Goal
  Details with more than 10 Events, and the dialog in its default, invalid, opening-value, stale
  and locked states; expected: no horizontal page scroll. _(NFR-006)_
- AC-3 changed to: Given the pass, then the owner runs the new rows and the re-stated rows GD-1 to
  GD-4, GD-10 to GD-12 and CG-1 in Chrome, Firefox and Safari, and the three new smoke rows in
  Safari-default; `implementation.md` records the results by exception, in words and without
  screenshots (`infra/AGENTS.md` → Recorded pass); every `not met` becomes a web story. _(NFR-005;
  `infra/AGENTS.md` → Manual verification)_
- AC-4 added: Given the runbook, then its preparation rows make the Progress data through the
  application only (Goal "G-Progress" with more than 10 Events, one fresh empty Goal per column),
  and a row that changes a Goal's progress saves the starting value back. _(D-05-09, D-05-11)_
