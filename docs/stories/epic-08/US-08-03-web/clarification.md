---
artifact_type: clarification
story: US-08-03-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-27T13:10:28Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-08/US-08-03-web/story.md, version: 1 }
---

# US-08-03-web — Clarification

## Questions

### Q1 [copy] — Wording of a week without a plan

- **Status:** answered
- **Question:** Do the texts of a week without a plan say "that week" / «того тижня», as the rest of
  the page does, or "this week" / «цього тижня», as the mockup draws them?
- **Why it matters:** It fixes two strings in `en` and `uk` and their tests. US-08-02-web C3 kept
  "that week" for the cards and the comparison on the same page, but did not decide for new sections.
- **Recommended:** "that week", so that the page has one wording (texts in context.md → Q1).
- **Answer:** "that week" (Recommended)
- **Decision:** The description and the empty line of a week without a plan say "that week" /
  «того тижня», with the texts recommended in context.md → Q1; the other texts are the mockup's.

## Decisions

- C1 (Q1): On a week without a plan Goal Progress says "that week" / «того тижня», not the mockup's
  "this week": description "The goals with time recorded or progress updated in that week. Start and
  End are the progress recorded before the week began and before it ended, not the progress of the
  goal today."; empty line "No goal had time recorded or progress updated in that week." (`uk` as in
  context.md → Q1).

## Assumptions

- A1: R1–R12 of context.md → Answered by the repository stand; the human vetoed none.

## Out of scope

- Computing Start, End or Change, sorting or filtering the Goals, and week boundaries in the web
  (R1, R2; ADR-014).
- Any change of the api contract or a second request (D-08-11).

## Needs an ADR

- None.

## Spec checklist

- `getWeekReview` carries `progress`; a missing or malformed one is the load error of the week (R10);
  the shared check of a Goal's fields is reused, not copied.
- The section last in both branches of `WeekContent`, outside the version views (AC-2); a semantic
  table named by its heading, the Goal as row header via `PlanGoalCell` with one badge and the link
  (R6, R7).
- Start and End as percent, Change in whole pp with a sign, 0 unsigned and muted: a named whole-pp
  style in `features/i18n` with its `en` / `uk` spec (ADR-020); `deviationTone` moved to a shared
  place.
- Below 640 px Start and End under the Goal with `sr-only` words (R8); 320 px without horizontal
  scroll.
- States: with a plan, without a plan with activity, the one line without activity and no
  description (R5), loading with a second skeleton section (R11); finalized same as pending (R12).
- Strings `en` + `uk` with the texts of C1 and the mockup.
- Browser checks (ADR-021): 320 px in `en` and `uk` per state, the keyboard path to the Goal link;
  page data with a progress Event in the week; the existing specs listed in context.md updated.

## Story changes

Edits to story.md, applied after confirmation:

- None.
