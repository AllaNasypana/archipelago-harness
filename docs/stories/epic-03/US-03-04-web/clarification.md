---
artifact_type: clarification
story: US-03-04-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-03T16:10:00Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-03/US-03-04-web/story.md, version: 2 }
---

# US-03-04-web — Clarification

## Questions

### Q1 [states] — Empty default (Active) read when only archived Goals exist

- **Status:** answered
- **Question:** With no URL filter the gate reads `view=active`. If the Workspace has Goals but all
  are archived, that read is empty. Which block does this story show for an empty Active read?
- **Why it matters:** AC-4 wording and its test; option (b) adds a second api call and a state
  that has no copy yet.
- **Recommended:** (a) "No goals yet" for any empty default read, as the Projects List does
  (`ProjectListEmpty`); US-03-05-web, which brings the filters and their empty states, decides
  whether that case gets the filtered-empty block.
- **Answer:** "No goals yet (Recommended)"
- **Decision:** Any empty default read shows "No goals yet" with Create Goal; no second read
  (D-03-23).

### Q2 [design] — Actions column below `sm` while it is empty

- **Status:** answered
- **Question:** Below `sm` View is hidden and Edit arrives only with US-03-06-web, so every Actions
  cell is empty below 640 px until then. Keep the column there?
- **Why it matters:** AC-3 test of the visible columns at 320 px.
- **Recommended:** (a) Keep it, as AC-3 and README → List say; US-03-06-web fills it with Edit.
  Its header stays named "Actions".
- **Answer:** "Keep it (Recommended)"
- **Decision:** The Actions column stays at every width, header "Actions"; below `sm` its cells
  are empty until US-03-06-web adds Edit.

## Decisions

- C1 (Q2): The Actions column is present at every width; below `sm` its cells are empty (View is
  shown from `sm`), header "Actions".
- D-03-23 (Q1): Any empty default (`view=active`) read shows "No goals yet" with Create Goal and
  no header Create Goal; one read only — recorded in the epic's decisions.md.

## Assumptions

- None.

## Out of scope

- URL filters and their empty states (US-03-05-web); the Edit row action (US-03-06-web).
- Telling "no Goal at all" from "only archived Goals" on an empty Active read (US-03-05-web may
  refine, D-03-23).

## Needs an ADR

- None.

## Spec checklist

- Route `/goals` (App Router, signed-in area), server gate reading through `lib/api` with
  `cache: 'no-store'`, following `nextCursor` to the end; `redirectIfSessionEnded` (R1, R11).
- Table: columns, order as returned, `th scope="row"` Name link to Goal Details, View row action
  from `sm`, table named by the page title, no whole-row click (AC-1, AC-2, R3, R4).
- Responsive columns per breakpoint and the muted line below `sm`, incl. "(archived)"; no
  horizontal scroll at 320 px (AC-3, R7).
- Archived Project badge in the Project column (R7, D-03-21).
- States: Default, Empty "No goals yet" for any empty default read (D-03-23, header action hidden,
  R5), Loading skeleton rows with `role="status"`, Error with Try again, no toast or auto-retry
  (R10).
- Progress via `formatPercent` (R9); every string `en` + `uk` keys (R8), incl. the new
  "(archived)" key.
- Tests: Vitest + Testing Library for the table, each state, breakpoint classes and Tab order; the
  gate's read and cursor loop.

## Story changes

- AC-4 changed to: Given a Goal of an archived Project, then "Archived" is shown next to its
  Project; given an empty default (Active) read — no Goal in the Workspace, or only archived ones
  — then "No goals yet" with Create Goal replaces the table and the header Create Goal is hidden.
  _(GOAL-AC-42, D-03-23)_
- AC-3 adds: the Actions column stays at every width (its cells are empty below `sm` until
  US-03-06-web). _(C1)_
