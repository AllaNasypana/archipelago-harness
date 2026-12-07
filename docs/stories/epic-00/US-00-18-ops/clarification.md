---
artifact_type: clarification
story: US-00-18-ops
layer: ops
version: 4
status: APPROVED
interview: done
updated_at: 2026-12-02T10:10:00Z
feedback:
  - "2026-11-30: re-entry after the owner revised D-03-09 following REVIEW (R1–R4); context.md v4 Drift: story.md AC-1 still requires macOS version, Keyboard navigation state and an Option+Tab result, and infra/AGENTS.md's not-run reason is waived for Safari-off rows."
  - "2026-12-02: re-entry after the owner revised D-03-09 again and added D-03-10; context.md v5 Drift: story.md v3 AC-1 still says 'current stable' versions, one shared evidence note and no Option+Tab result in default Safari."
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-00/US-00-18-ops/story.md, version: 5 }
---

# US-00-18-ops — Clarification

## Questions

### Q1 [manual] — Who makes the pass, and when

- **Status:** answered
- **Question:** Who makes the pass, and when? The stage agents cannot drive Safari or Firefox, and
  for an ops story a manual check without evidence blocks REVIEW. Is `not run` for a whole
  browser acceptable?
- **Why it matters:** decides whether IMPLEMENTATION can finish and what REVIEW accepts.
- **Recommended:** the implementor writes the runbook and the empty result table (Chrome rows only
  if its tools can); the human runs the pass in all three browsers and gives versions and evidence
  before REVIEW. `not run` for a whole browser is not accepted (AC-1).
- **Answer:** "Human runs all 3 (Recommended)"
- **Decision:** The implementor writes the runbook and an empty results table; the owner runs all three browsers and gives versions and evidence before REVIEW; a whole-browser `not run` is not accepted (D-03-09).

### Q2 [verification] — Expected result in Safari with "Press Tab to highlight" off

- **Status:** answered
- **Question:** Safari-off skips links and buttons on Tab by design, while NFR-005 Tables says
  links are reached with Tab. What is the expected result in the off mode?
- **Why it matters:** without it every link row in Safari-off is a false `not met`.
- **Recommended:** off mode: Tab reaches form fields, Option+Tab reaches links and buttons; a stop
  skipped by plain Tab is browser behaviour, recorded, not a defect. On mode: the full checklist
  with plain Tab.
- **Answer:** "Option+Tab counts (Recommended)"
- **Decision:** Safari-off: Tab reaches fields, Option+Tab reaches links/buttons; a plain-Tab skip is recorded, not a defect; Safari-on: full checklist with plain Tab (D-03-09).

### Q3 [environments] — macOS Keyboard navigation setting

- **Status:** answered
- **Question:** Pin macOS System Settings → Keyboard → "Keyboard navigation" for the pass?
- **Why it matters:** an unpinned system setting makes Firefox results unrepeatable.
- **Recommended:** on for the whole pass; record its state and the macOS version.
- **Answer:** "On, record it (Recommended)"
- **Decision:** macOS Keyboard navigation on for the whole pass; its state and the macOS version are recorded (D-03-09).

### Q4 [environments] — Dev server or production build

- **Status:** answered
- **Question:** `next dev --experimental-https` (README) or a production build?
- **Why it matters:** setup steps; the dev tools may add Tab stops; `next start` has no HTTPS while
  the session cookie is Secure.
- **Recommended:** the dev server over HTTPS; a Next.js dev-tools Tab stop is ignored and noted once.
- **Answer:** "Dev server HTTPS (Recommended)"
- **Decision:** The pass runs on `next dev --experimental-https`; a Next.js dev-tools Tab stop is ignored and noted once (D-03-09).

### Q5 [scope] — 320 px layout in Safari and Firefox

- **Status:** answered
- **Question:** US-00-16-web sends "Safari and Firefox" (320 px layout) here; is a layout check
  part of the pass?
- **Why it matters:** widens the checklist.
- **Recommended:** keyboard only; a layout overflow seen along the way is recorded as an
  observation (page, width, browser) via the AC-5 path.
- **Answer:** "Keyboard only (Recommended)"
- **Decision:** Keyboard only; a layout overflow seen along the way is recorded as an observation (page, width, browser) via the AC-5 path.

### Q6 [scope] — Widths for AC-3/AC-4 and the drawer

- **Status:** answered
- **Question:** At which widths are AC-3 and AC-4 made, and does "the sidebar" include the drawer
  below 768 px (a Radix dialog)?
- **Why it matters:** the drawer gets the dialog rules; widths multiply rows.
- **Recommended:** AC-3/AC-4 at 1280 px, sidebar expanded and collapsed; the drawer at 360 px with
  the dialog rules (focus inside, Escape returns to Menu); AC-2 at 320 px and 360 px.
- **Answer:** "1280 + drawer at 360 (Recommended)"
- **Decision:** AC-3/AC-4 at 1280 px, sidebar expanded and collapsed; the drawer at 360 px under the dialog rules (focus inside, Escape returns to Menu); AC-2 at 320 px and 360 px.

### Q7 [verification] — Where results and evidence live

- **Status:** answered
- **Question:** Where do results live, and in what form is the evidence?
- **Why it matters:** the runbook is reused by US-03-13-ops and must carry no run data.
- **Recommended:** the runbook holds steps and expected results only; the results table (step ×
  browser × Safari mode, status, versions, date) goes in `implementation.md`; a screenshot only for
  a `not met`, text notes otherwise.
- **Answer:** "Results in implementation.md (Recommended)"
- **Decision:** The runbook holds steps and expected results only; the results table goes in `implementation.md`; a screenshot only for a `not met`, text notes otherwise (D-03-09).

### Q8 [scope] — States, locale and data

- **Status:** answered
- **Question:** Which states, locale and data are in the pass? No seed script exists; error and
  loading states need a failing or slow api.
- **Why it matters:** sizes the checklist and its preparation.
- **Recommended:** `en` (plus choosing УКР and back); preparation through the UI: one account, an
  Active and an Archived Project, a changed form for Unsaved Changes (leave by sidebar link, Back,
  language, Log out); error and loading states out (unit tests, US-00-15-web). Typeahead: one row
  per menu.
- **Answer:** "en, UI-prepared data (Recommended)"
- **Decision:** `en` plus choosing УКР and back; data prepared through the UI (one account, an Active and an Archived Project, a changed form left by sidebar link, Back, language and Log out); error and loading states out; typeahead one row per menu.

### Q9 [verification] — AC-1 after the revised D-03-09

- **Status:** answered
- **Question:** D-03-09 was revised by the owner after REVIEW; AC-1 still requires the macOS
  version, Keyboard navigation on and an Option+Tab result in Safari-off, and per-step evidence.
  Rewrite AC-1 to match the revised D-03-09, including waiving the infra/AGENTS.md not-run reason
  for Safari-off rows?
- **Why it matters:** SPECIFICATION and REVIEW check against AC-1; the conflict would send the
  story back again.
- **Recommended:** rewrite AC-1 per revised D-03-09 (see Story changes once answered).
- **Answer:** "Так, цей текст (Recommended)"
- **Decision:** AC-1 is rewritten per the revised D-03-09 (text under Story changes); for this
  story the infra/AGENTS.md `not run` reason is waived for Safari-off rows. Q1, Q2, Q3 and Q7
  decisions are superseded where they conflict with the revised D-03-09.

### Q10 [verification] — The ACs after D-03-09 (2026-12-02) and D-03-10

- **Status:** answered
- **Question:** D-03-09 now asks for exact browser versions, results by group with an
  observation, six Option+Tab smoke rows in default Safari, `n/a`, row marks and three added
  rows; D-03-10 fixes the focus after a locale switch. Rewrite AC-1 and extend AC-2, AC-3 and
  AC-4 to match (text under Story changes once answered)?
- **Why it matters:** SPECIFICATION and REVIEW check against the ACs; AC-1 v3 contradicts the
  decision it cites.
- **Recommended:** yes; also carry the first review's R5 and R7 into the spec checklist (T-1
  order as built, "visual order" wording).
- **Answer:** "так"
- **Decision:** AC-1 is rewritten and AC-2, AC-3, AC-4 extended per D-03-09 (2026-12-02) and
  D-03-10 (text under Story changes). Q2, Q3, Q7 and Q9 are superseded where they conflict.

### Q11 [scope] — The focus ring of D-03-11 / D-03-12 in the pass

- **Status:** answered
- **Question:** US-00-19-web hands this pass (a) the visible ring (2px `#cf6a36`, 1px offset;
  fields keep their border), (b) no ring on a mouse click, (c) forced colors, (d) what the
  focused page title shows (D-4, D-5). Which join the checklist? (context.md v6 Q1)
- **Why it matters:** (a), (d) change F-2, V-1, N-1, D-4, D-5; (b), (c) are not keyboard checks.
- **Recommended:** (a) and (d) in; (b) and (c) out, to EPIC-11.
- **Answer:** "(a) + (d) (Recommended)"
- **Decision:** The visible-focus rows expect the D-03-11 / D-03-12 ring (field border on Name
  and Description); D-4 and D-5 record in words what the focused title shows; no mouse-click or
  forced-colors row (EPIC-11). Recorded as D-03-13.

## Decisions

- D-03-13 (owner, 2026-12-02, Q11): the pass checks the ring only as a keyboard shows it.

- D-03-09 revised by the owner, 2026-12-02 (Q10): exact browser versions; full checklist in
  Chrome, Firefox and Safari-on, six Option+Tab smoke rows in default Safari, other cells `n/a`;
  results by group and column with an observation; rows marked `browser-only` / `covered`; three
  added rows. Supersedes the 2026-11-30 revision below.
- D-03-10 (owner, 2026-12-02): after a locale switch the focus stays on the language control.
- D-03-09 revised by the owner after REVIEW, 2026-11-30 (Q9): "current stable" versions, Safari-off
  is expected behaviour (no Option+Tab result, no `not run` reason, no defect entry), no macOS
  version or Keyboard navigation state, one shared evidence note, no per-cell notes or screenshots.
- D-03-09 (Q1–Q4, Q7, original): who runs the pass, Safari-off expectation, macOS Keyboard navigation on,
  dev server over HTTPS, results in `implementation.md` — recorded in the epic's decisions.md.
- C1 (Q5): the pass is keyboard only; a layout overflow seen along the way is an observation
  (page, width, browser) that follows the AC-5 path.
- C2 (Q6): AC-3 and AC-4 at 1280 px, sidebar expanded and collapsed; the nav drawer at 360 px
  under the dialog rules (focus inside, Escape returns focus to Menu); AC-2 at 320 px and 360 px.
- C3 (Q8): `en` locale plus switching to УКР and back; data prepared through the UI (one account,
  an Active and an Archived Project, a changed form left by sidebar link, Back, language change
  and Log out); typeahead one row per menu.

## Assumptions

- A1 (Q8): the error and loading states of Archive and the forms are covered by unit tests
  (US-00-15-web) and need no manual rows.

## Out of scope

- A 320 px layout checklist in Safari and Firefox (C1).
- Error and loading states (A1); the `uk` locale beyond switching to it and back (C3).
- EPIC-01 auth screens (EPIC-10); automated browser tests (EPIC-11); fixing any `not met` (AC-5).
- "No ring on a mouse click" and forced colors (D-03-13; EPIC-11).

## Needs an ADR

- None.

## Spec checklist

- Q10 wins over any older line below: Safari-off smoke rows with Option+Tab, header with exact
  versions, results by exception (group line with observation; `not met` / `not run` rows
  listed), `n/a` in the vocabulary (F-7 is `n/a`, not `not run`), each row marked `browser-only`
  or `covered`.
- New rows: focus not hidden behind the sticky header (09a, WCAG 2.4.11); Shift+Tab through a
  form; Cmd+R and Cmd+W on a changed form show the browser's confirmation (FR-050).
- M-4, M-5, M-9: the focus landing is an expected result (D-03-10), not an observation.
- T-1 expected order as built: Create Project in the page header, then the filter, then the rows
  (first review, R5); F-1 and V-2 say "visual order", not "the picture's order" (R7).
- Runbook file under `docs/runbooks/` (kebab-case, named for the keyboard pass, not EPIC-02) with
  sections reusable by US-03-13-ops; each step: action, expected result, what if it differs.
- Environment steps: `pnpm db:up`, dev server over HTTPS, macOS Keyboard navigation on, Safari
  "Press Tab to highlight" off/on, how to record browser and macOS versions; data preparation
  through the UI (C3).
- Checklist rows for AC-2 (both menus at 320 and 360 px incl. typeahead), AC-3 (Create and Edit
  Project at 1280 px), AC-4 (Projects List, Project Details, Archive and Unsaved Changes dialogs,
  sidebar expanded/collapsed at 1280 px, drawer at 360 px), each with its expected result from
  NFR-005, FR-045, FR-051 and web topics 09a/10a.
- Q11 (D-03-13): F-2, V-1, N-1 expect the 2px `#cf6a36` ring with a 1px offset on buttons,
  links, pills, the toggle, menu items and the Priority card, and a border without a ring on
  Name and Description; D-4, D-5 ask for the focused title's look in words; no mouse-click or
  forced-colors row; N-5 drops the 360–374 px "known gap" note (context R26).
- Results template for `implementation.md` per D-03-09 (3), (4); how a `not met` names defect
  and owning layer (AC-5).
- The owner's pass as the manual verification step before REVIEW (D-03-09 (1)).

## Story changes

- Q11 (v5 of story.md): AC-3 "the focus is visible on every control" becomes "the focus is
  visible on every control: the ring of D-03-11 / D-03-12 on buttons, links and the Priority
  option card, the field border on Name and Description". AC-4 adds: "after Archive and Restore
  what the focused page title shows is recorded in words". Notes add: "No ring on a mouse click
  and forced colors are not rows of the pass (D-03-13, EPIC-11)." `depends_on` text unchanged;
  `epic_refs` add D-03-11, D-03-12, D-03-13.
- Q10 (v4 of story.md): AC-1 changed to: Given a runbook checklist in `docs/runbooks/` with exact
  steps, each row marked `browser-only` or `covered`, when the owner makes the pass on macOS (dev
  server over HTTPS) — the full checklist in Chrome, Firefox and Safari with "Press Tab to
  highlight each item on a webpage" on, six smoke rows with Option+Tab in default Safari — then
  `implementation.md` has the header (check date, role, exact browser versions, dev-tools Tab
  stop yes / no), one result line with what was observed per checklist group and column, and
  every `not met` and `not run` (reason, who can run it) on its own line; a row that does not
  apply is `n/a` with the reason in the runbook; no whole browser is `not run`. AC-2 adds: after
  a language switch the focus stays on the language control (D-03-10). AC-3 adds: Shift+Tab
  reverses the order; Cmd+R and Cmd+W on a changed form show the browser's own confirmation
  (FR-050). AC-4 adds: the focused control is never hidden behind the sticky header (09a).
  `brd_refs` add FR-050; `epic_refs` add D-03-10.
- Q9 (v3 of story.md, superseded by v4): AC-1 rewritten per D-03-09 as revised on 2026-11-30.
- v2 of story.md: AC-1 rewritten per the original D-03-09; AC-3 adds "at 1280 px"; AC-4 names
  the dialogs, the sidebar expanded and collapsed at 1280 px and the drawer at 360 px; Notes add
  keyboard only, `en` with a switch to УКР and back, error and loading states out; `epic_refs`
  add D-03-09.
