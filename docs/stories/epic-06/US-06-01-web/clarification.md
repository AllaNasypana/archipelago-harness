---
artifact_type: clarification
story: US-06-01-web
layer: web
version: 1
status: DRAFT
interview: in-progress
updated_at: 2026-12-16T12:10:25Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-06/US-06-01-web/story.md, version: 1 }
---

# US-06-01-web — Clarification

## Questions

### Q1 [dependencies] — Previous / Next Mondays and the last plannable Sunday — blocking

- **Status:** answered
- **Question:** The planning state gives `weekStart`, `weekEnd`, `currentWeekStart` and
  `lastPlannableWeekStart` only. Where do the previous Monday, the next Monday and the Sunday of
  the last plannable week come from?
- **Why it matters:** AC-2 (links) and AC-3 (dimmed weeks) need them; ADR-014 → Web and ADR-017
  forbid the web to compute a week boundary.
- **Recommended:** (c) a small api story adds `previousWeekStart`, `nextWeekStart` and
  `lastPlannableWeekEnd` to `GET /focus/planning-state`: ADR-014 stays intact, one read, no
  redirect. Alternatives: (a) UTC calendar-day arithmetic in the web, with an ADR-014 note;
  (b) links by ±1 day resolved through D-06-06, also with a note, the Sunday still missing.
- **Answer:** "Small api story (Recommended)"
- **Decision:** Api contract gap: a new api story adds `previousWeekStart`, `nextWeekStart` and
  `lastPlannableWeekEnd` to `GET /focus/planning-state`; this story is BLOCKED until it is DONE.
  The web only renders these dates.

### Q2 [scope] — What the tabs show in this story — blocking

- **Status:** answered
- **Question:** The tab contents are later stories. What does each tab body show here?
- **Why it matters:** Fixes what AC-5 tests and what later stories replace.
- **Recommended:** The section card with its heading only (Weekly Plan / Version History /
  Planned vs Actual), plus the beyond-range block on the Plan tab (AC-4); the Empty state stays
  with US-06-03-web.
- **Answer:** "Card with heading (Recommended)"
- **Decision:** Each tab body is its section card with the heading only; the Plan tab also shows the
  beyond-range block. No Empty state here (US-06-03-web).

### Q3 [states] — What is static and what waits for the read

- **Status:** answered
- **Question:** Which parts of the page are static, and which wait for the planning-state read?
- **Why it matters:** Fixes the Loading and Load error states and the Suspense boundary.
- **Recommended:** Static: title, subtitle, tab links. The gate renders badge, week control,
  banner and tab body, with a skeleton week control and card as fallback. Load error replaces the
  tab body with Try again.
- **Answer:** "Title and tabs stay (Recommended)"
- **Decision:** Title, subtitle and tab links are static; badge, week control, banner and tab body wait
  for the read behind a skeleton week control and card. Load error replaces the tab body, with
  Try again.

### Q4 [navigation] — The corrected URL and its history entry

- **Status:** answered
- **Question:** (1) Is a non-date corrected to `/weekly-focus` or to `?week=<current Monday>`?
  (2) Is the correction a replace? (3) Do Previous / Next / calendar keep `&tab=`?
- **Why it matters:** Fixes the redirects and browser Back behavior (AC-1, AC-5).
- **Recommended:** (1) `/weekly-focus`, keeping a valid `tab`; (2) replace; (3) yes, and week and
  tab links are pushes.
- **Answer:** "Yes, all of it (Recommended)"
- **Decision:** A non-date is corrected to `/weekly-focus`, keeping a valid `tab`; every correction is a
  replace; changing the week keeps `&tab=`; week and tab links are pushes.

### Q5 [copy] — Past-week badge capitalisation

- **Status:** answered
- **Question:** "Past Week · Not Finalized" (FR-032, epic state 14) or "Past week · Not
  finalized" (mockup)?
- **Why it matters:** Fixes the `en` strings and the tests that query them.
- **Recommended:** The mockup's sentence case, as every other badge of the app.
- **Answer:** "Past week · Not finalized (Recommended)"
- **Decision:** Sentence case: "Past week · Not finalized" / "Past week · Finalized".

### Q6 [design] — The week calendar's keyboard and "This week"

- **Status:** answered
- **Question:** Adopt the mockup's week mode (Arrow Up/Down by week, Left/Right by day, dimmed
  weeks skipped, a footer with the limit line and This week) as options of the shared
  `DatePicker`?
- **Why it matters:** Fixes the extension of a shared component.
- **Recommended:** Yes, as options, so other date fields are unchanged.
- **Answer:** "Yes, as in the mockup (Recommended)"
- **Decision:** The shared `DatePicker` gets a week mode, skipping of dimmed weeks and a footer (limit
  line, This week) as options; date fields elsewhere do not change.

## Decisions

- C1 (Q1): previous Monday, next Monday and the last plannable Sunday come from
  `GET /focus/planning-state`, added by a new api story; the web computes none of them.
- C2 (Q2): tab bodies are section cards with the heading only, plus the beyond-range block on Plan.
- C3 (Q3): title, subtitle and tab links are static; everything else waits for the read.
- C4 (Q4): non-date → `/weekly-focus`; corrections replace; the tab survives a week change; week
  and tab links push.
- C5 (Q5): past-week badges in sentence case.
- C6 (Q6): week mode, dimmed-week skipping and footer are options of the shared `DatePicker`.

## Assumptions

- None.

## Out of scope

- Tab contents and the Empty / "No confirmed plan" states (US-06-03-web and later stories).

## Needs an ADR

- None.

## Spec checklist

- Route and gate: `week` / `tab` parsing, static frame, Suspense boundary, skeleton, Load error.
- URL correction per D-06-06 and C4: non-Monday, non-date, a date `GET /weeks/of` refuses; tab kept.
- Planning-state adapter with the three new dates; which field feeds which control.
- Week control: links, Next `aria-disabled`, Go to the current week; badge per week kind.
- `DatePicker` week mode: options, keyboard, dimming, footer, focus return; other uses unchanged.
- Past-week banners, beyond-range block, tab bodies; `en` + `uk` keys; 320 px.

## Story changes

Proposed; to be applied after the human's confirmation:

- AC-1 add: a date that is not a Monday opens its week and a value that is not a date opens the
  current week, the URL replaced (D-06-06) and a valid `tab` kept.
- AC-3 add: the calendar footer has This week.
- AC-5 add: changing the week keeps the tab; each tab shows its section card with the heading only.
- Notes add: the previous and next Mondays and the last plannable Sunday come from the planning
  state (C1).
- `depends_on` becomes the new api story (set by the backlog amend).
