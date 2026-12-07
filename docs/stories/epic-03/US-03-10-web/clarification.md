---
artifact_type: clarification
story: US-03-10-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-04T09:35:00Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-03/US-03-10-web/story.md, version: 2 }
---

# US-03-10-web — Clarification

## Questions

### Q1 [states] — Where the Goals section's Loading and Error states live

- **Status:** answered
- **Question:** Mockup 18 draws no Loading or Error state for the Goals section. (a) Section
  level: the Project details render as soon as the Project is read; the Goals card shows its
  title (and Create Goal on an Active Project) with skeleton rows while the Goals load, and an
  inline Error block with Try again if the Goals read fails; both reads start together. (b) Page
  level: the page waits for both reads and a failed Goals read shows the whole page's Error, as
  the Projects List did for counts (US-03-09-web).
- **Why it matters:** decides the Suspense boundaries, the fallback and error components and the
  tests of AC-4.
- **Recommended:** (a). AC-4 scopes both states to "the section"; the Project details do not
  depend on the Goals. Create Goal stays visible on an Active Project during Loading and Error.
- **Answer:** "Section level (Recommended)"
- **Decision:** C1 — Loading and Error are section-level (option a).

### Q2 [copy] — Empty text on an archived Project

- **Status:** answered
- **Question:** Mockup 18 changes the empty text to "Create the first goal of this project." /
  "Створіть першу ціль цього проєкту.", drawn only for an Active Project. An archived Project
  with no Goals has no Create Goal. What does its empty block say?
- **Why it matters:** one more `en`/`uk` string pair and a branch in the empty block.
- **Recommended:** Active: the mockup's invitation with the primary Create Goal. Archived: "No
  goals yet" with "This project has no goals." / "У цього проєкту немає цілей.", no action. The
  built "Goals of this project will appear here." is dropped.
- **Answer:** "Split by state (Recommended)"
- **Decision:** C2 — empty text depends on the Project's state (as recommended).

## Decisions

- C1 (Q1): The Project details render as soon as the Project is read; the Goals section has its
  own Suspense boundary. While the Goals load, the section shows its title, Create Goal (Active
  Project only) and four-column skeleton rows; a failed Goals read shows an inline `StateBlock`
  in the section ("Couldn't load goals", text, Try again) and the rest of the page stays usable.
  The Project and Goals reads start together (no waterfall). A session-ended Goals read still
  redirects to sign-in.
- C2 (Q2): Empty block title "No goals yet" / "Цілей ще немає" in both states. Active Project:
  text "Create the first goal of this project." / "Створіть першу ціль цього проєкту." with a
  primary Create Goal. Archived Project: text "This project has no goals." / "У цього проєкту
  немає цілей.", no action. The key `goalsEmptyText` ("Goals of this project will appear here.")
  is replaced.

## Assumptions

- A1 (R7, drift): `projects` imports the Goals read and components through `@/features/goals`
  (`index.ts`), not `server.ts` (pattern 08); the story Notes are corrected accordingly.
- A2 (R11): The Error block reuses `goals.list.loadError.title`, `goals.details.loadError.text`
  and `.retry`; no new error strings.

## Out of scope

- Row actions, filters and sorting in the section (AC-1, ADR-018).
- Aggregate Project progress (PRJ-AC-013).
- Any api change: the Goals list read of US-03-04-api is used as is (`view=all`, `projectId`).

## Needs an ADR

- None.

## Spec checklist

- Route `/[locale]/projects/[id]` composition: the existing Project gate plus a separate Suspense
  boundary for the Goals section; both reads start together (pattern 06, ADR-019 server gate).
- The read: `requireGoals(locale, { view: 'all', projectId })` through `@/features/goals`, every
  page followed (ADR-013); `null` → section Error; session end → redirect.
- Section header: `h2#goals-title`, Create Goal `outline` `ButtonLink` to
  `/<locale>/goals/create?projectId=<id>` on an Active Project only, shown in loaded, loading and
  error states.
- Table: native `table` `aria-labelledby="goals-title"`, columns Name (`th scope="row"`, link to
  Goal Details), Priority, Status (from `lg`), Progress (from `sm`, bar from `lg`); muted line
  under the Name below `lg`/`sm`; Archived badge for archived Goals beside their own status
  (D-03-21, D-03-22); API order; no Actions/Project columns. Reuse or parametrize `GoalTable` /
  `GoalTableFrame` without breaking the Goals List (frame name and column set).
- Loading: four-column skeleton rows inside the section card. Error: `StateBlock inline` with
  Try again (`useRetryLoad`).
- Empty: per C2, Active vs Archived; new `en` + `uk` keys and the removed key.
- 320 px: no horizontal page scroll (NFR-006); widths count the sidebar.
- Tests (pattern 12, ADR-001): table semantics and order, archived Goal rendering, Create Goal
  presence/variant by Project state and state of the section, empty per state, Error with Try
  again, skeleton fallback, `uk` keys present.

## Story changes

Edits to story.md, applied after the human's "yes" (story.md v2):

- AC-3 changed to: Given a Project without Goals, then the section shows "No goals yet" with, on
  an Active Project, "Create the first goal of this project." and the primary Create Goal, and on
  an archived Project, "This project has no goals." and no action. _(EPIC-02 PRJ-AC-013, C2)_
- AC-4 changed to: Given the section, then it follows the table rules of NFR-005 (name, row
  header, Tab only); the Project details render without waiting for the Goals; while the Goals
  load the section shows skeleton rows, and a failed read shows an error with Try again inside
  the section, the rest of the page staying usable. _(NFR-005, GOAL-AC-42, C1)_
- Notes: "through the `goals` feature's server entry" → "through the `goals` feature's public
  entry (`@/features/goals`, pattern 08)"; "Whether the section is a table or a list is the
  mockup's; AC-4 applies if it is a table." → "The section is a table (mockup 18)."
