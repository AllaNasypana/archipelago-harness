---
artifact_type: clarification
story: US-06-16-ops
layer: ops
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-21T08:37:52Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-06/US-06-16-ops/story.md, version: 2 }
---

# US-06-16-ops — Clarification

## Questions

### Q1 [scope] — Deferred rows that are not Weekly Focus

- **Status:** answered
- **Question:** AC-1 puts every deferred row in the Weekly Focus group, but US-00-35-web (curl
  against `next start` with `APP_ORIGIN`, `GOOGLE_*`), US-00-36-web (offline saves across
  Contributions, Progress, Projects, Log out) and US-06-21/22-web (Goal and Project dialogs) are
  not Weekly Focus. Where do they go?
- **Why it matters:** the runbook's groups, columns and `n/a` reasons.
- **Recommended:** US-06-21/22-web as new rows of GD and D; US-00-36-web as an offline group
  (Chrome, Firefox DevTools Offline; Safari `n/a` as §4 Offline); US-00-35-web in its own
  section run once, not per browser (no keyboard part).
- **Answer:** "Split by kind (Recommended)"
- **Decision:** US-06-21-web and US-06-22-web rows go to the existing GD and D
  groups; US-00-36-web is an offline group (Chrome and Firefox with DevTools Offline, Safari `n/a`
  as §4 Offline); US-00-35-web is its own section, run once and not per browser. AC-1 is reworded
  so (Story changes).

### Q2 [acceptance] — "Five Goals" at 320 px after D-06-37 / D-06-38

- **Status:** answered
- **Question:** AC-3 says "five Goals"; D-06-37/D-06-38 lift the limit, US-06-26-web asks for
  six or more at 320 px, and US-06-02-web's row still expects an "at most 5" hint.
- **Why it matters:** the 320 px rows and their expected text.
- **Recommended:** seven Goals at 320 px (`en`, `uk`), the hints name no upper limit
  (D-06-38); US-06-02-web's row is restated so.
- **Answer:** "Seven Goals, no limit text (Recommended)"
- **Decision:** The 320 px plan-form rows (`en`, `uk`) use seven Goals; the lines
  under the Select name no upper limit (D-06-38); the US-06-02-web row that expected "at most 5"
  is restated so. AC-3 changes from five to seven Goals (Story changes).

### Q3 [data] — Data for the pass

- **Status:** answered
- **Question:** AC-5 says application only. Use a new Project with its own Goals for the pass?
- **Why it matters:** plans with G-Active etc. add week lines to the Archive / Complete dialogs
  of kept GD and D rows (D45).
- **Recommended:** a new Project "Focus" with Goals WF-1…WF-7, the finalized W3 of P-13 reused
  (no new SQL; D-06-02).
- **Answer:** "New Project \"Focus\" (Recommended)"
- **Decision:** The pass uses a new Project "Focus" with Goals WF-1…WF-7 made in
  the application; the finalized week W3 of P-13 is reused, no new SQL (D-06-02).

### Q4 [verification] — Existing rows to re-run

- **Status:** answered
- **Question:** Which existing rows re-run because EPIC-06 changed them (dialogs with impact
  lines, Goal banner, Project forms, the new sidebar link)?
- **Why it matters:** Which rows the runbook gets and how the pass is run.
- **Recommended:** the GD and D rows that open those dialogs, F-1, and the sidebar rows of N
  and M; SPECIFICATION lists the IDs (infra/AGENTS.md → later pass).
- **Answer:** "Only the changed rows (Recommended)"
- **Decision:** Re-run only the rows EPIC-06 changed: the GD and D rows that open
  the dialogs with impact lines, F-1, and the sidebar rows of N and M; SPECIFICATION lists the row
  IDs from the diff since the last pass (infra/AGENTS.md → later pass).

### Q5 [manual] — NVDA and touch checks of US-06-06-web

- **Status:** answered
- **Question:** US-06-06-web asks for NVDA (Windows) and a touch device; the runbook is macOS.
- **Why it matters:** Which rows the runbook gets and how the pass is run.
- **Recommended:** VoiceOver in Safari; touch by Chrome device emulation; NVDA `not run`
  unless the owner names a Windows machine.
- **Answer:** "VoiceOver + emulation (Recommended)"
- **Decision:** The reordering announcements are checked with VoiceOver in
  Safari; touch drag with Chrome device emulation; NVDA is recorded as `not run` with the reason
  (no Windows machine).

### Q6 [manual] — Smoke rows and screenshot evidence

- **Status:** answered
- **Question:** Which new rows are smoke rows, and where does screenshot evidence live?
- **Why it matters:** Which rows the runbook gets and how the pass is run.
- **Recommended:** smoke: the Weekly Focus link, the week range button, the plan form Tab
  order, the Unsaved Changes loop and Esc return, wizard step 1 Tab order; screenshots stay with
  the owner, `implementation.md` states what they showed.
- **Answer:** "The five proposed (Recommended)"; "With you, described in text (Recommended)"
- **Decision:** New smoke rows: the Weekly Focus sidebar link, the week range
  button, the plan form Tab order, the Unsaved Changes loop with the Esc return, the wizard step 1
  Tab order. Screenshots stay with the owner and are not committed; `implementation.md` states
  what each showed.

## Decisions

- C1 (Q1): deferred rows are placed by kind — US-06-21/22-web in GD and D, US-00-36-web in an
  offline group (Safari `n/a`), US-00-35-web in a section run once; the rest in Weekly Focus.
- C2 (Q2): the 320 px plan-form rows use seven Goals and expect no upper limit in the hints
  (D-06-38); the US-06-02-web "at most 5" row is restated.
- C3 (Q3): data is a new Project "Focus" with Goals WF-1…WF-7; finalized W3 of P-13 is reused.
- C4 (Q4): only the rows EPIC-06 changed are re-run (GD and D dialog rows, F-1, sidebar rows of
  N and M); SPECIFICATION lists the IDs.
- C5 (Q5): VoiceOver in Safari for announcements, Chrome device emulation for touch, NVDA
  `not run`.
- C6 (Q6): five new smoke rows (Q6); screenshots stay with the owner, described in
  `implementation.md`.

## Assumptions

- A1 (context.md → Drift): the wizard rows follow D-06-05 (c) and D-06-36 (step 1 renders for
  any signed-in user; steps 2–3 need usable ids), not the README line that still says a step
  outside a fresh registration redirects.

## Out of scope

- App code; any fix of a `not met` row (it becomes a web story, AC-4).
- Correcting the README → Onboarding wizard line (ONB-07 drift).
- NVDA on Windows and a real touch device.
- ADR-021 (Proposed).

## Needs an ADR

- None.

## Spec checklist

- Files: `docs/runbooks/keyboard-verification.md` only — scope paragraph, smoke list, P rows, new
  groups, Re-run table, §6 template lines.
- Groups and row IDs: Weekly Focus; onboarding wizard; 320 px rows (`en`, `uk`); new GD and D
  rows (US-06-21/22-web); the offline group; the US-00-35-web section; each deferred row of
  context.md mapped to one row ID.
- Preparation rows: Project "Focus", WF-1…WF-7, plans and versions per week, Contributions on
  plan Goals and one outside Goal, a fresh registration per wizard column, reuse of W3 (C3;
  R3–R6).
- Columns and `n/a` reasons: Chrome, Firefox, Safari, Safari-default smoke; Safari offline
  `n/a`; NVDA `not run`; VoiceOver and device-emulation rows (C5).
- Re-run list by row ID from the diff since US-05-20-ops (C4).
- Expected texts from the `en`/`uk` catalogues and the US-06-15-web spec; no upper limit in the
  hints (C2); wizard behaviour per A1.
- Recording: by exception in `implementation.md`; screenshots described, not committed (C6);
  the owner's observations asked for up front.
- Verification and rollback: `pnpm format:check`; reverting the runbook commit.

## Story changes

Edits to story.md, applied after confirmation:

- AC-1 changed to:

  - **AC-1** Given `docs/runbooks/keyboard-verification.md`, then it has a group for Weekly Focus
    with rows for the week control and its calendar, the tabs, the plan form (Select, Planned
    fields, Enter and Ctrl/Cmd+Enter, Remove, Confirm and Save while blocked), reordering from the
    keyboard with its announcements, Edit, Save and the conflict, Carry Forward, the History
    disclosure, the Comparison pills and Tooltip, and Unsaved Changes on a week switch and a tab
    change. Every deferred check of this epic's web stories is one of the runbook's rows: the
    Weekly Focus ones in that group, those of US-06-21-web and US-06-22-web in the GD and D groups,
    those of US-00-36-web in an offline group (Chrome and Firefox; Safari `n/a`), those of
    US-00-35-web in a section run once, not per browser. _(NFR-005; FR-050, FR-051)_

- AC-3 changed to:

  - **AC-3** Given the runbook, then 320 px rows, each in `en` and `uk`, cover the plan form with
    seven Goals, whose lines under the Select name no upper limit (D-06-38), the Comparison with
    Unplanned Attention, an open History snapshot and each wizard step; expected: no horizontal
    page scroll. _(NFR-006; BR-032; BR-019)_

- AC-4 changed to:

  - **AC-4** Given the pass, then the owner runs the new rows and the existing rows EPIC-06 changed
    in Chrome, Firefox and Safari and the smoke rows in Safari-default; `implementation.md` records
    the results by exception (`infra/AGENTS.md` → Recorded pass); every `not met` becomes a web
    story. _(NFR-005)_

- `brd_refs` gains BR-019.
