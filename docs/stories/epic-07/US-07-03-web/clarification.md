---
artifact_type: clarification
story: US-07-03-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-23T16:44:42Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-07/US-07-03-web/story.md, version: 2 }
---

# US-07-03-web — Clarification

## Questions

### Q1 [design] — Priority and columns on narrow screens (blocking)

- **Status:** answered
- **Question:** Where does a Goal's Priority stand on a narrow screen, and from which width do the
  Priority column and the progress bar appear?
- **Why it matters:** AC-1 asks for the Priority of every Goal, but the mockup hides that column below
  `md` and puts the value nowhere, while README → Mobile shows a hidden column's value under the
  name. At `md` the mockup's fixed columns (Priority 96, two times 112 each, Progress 160) already
  take 480 px, the whole content column README gives for a 768 px viewport, so no room is left for
  the Goal name. 768 px is not among the widths the mockups were checked at.
- **Options:** (a) below `lg` the Priority badge stands under the name beside the Project, and the
  Priority column and the progress bar appear from `lg`; (b) as the mockup, with Priority under the
  name below `md` and narrower columns at `md`; (c) as the mockup, no Priority below `md`.
- **Recommended:** (a). No value is lost at any width, and the Goals list shows its bar from `lg`
  too. The rest stays as drawn: Project a line under the name below `xl`, the two times as lines
  below `sm`, the Progress percentage always. With a browser check at 320 and 768 px.
- **Answer:** "(a) Under the name below lg (Recommended)"
- **Decision:** Below `lg` the Priority badge stands under the Goal name beside the Project; the
  Priority column and the progress bar appear from `lg`. The rest as the mockup: Project a line
  under the name below `xl`, the two times as lines below `sm`, the Progress percentage always.

### Q2 [design] — Badge of a Goal that is Completed and archived, or under an archived Project

- **Status:** answered
- **Question:** Which badge does a Goal get that is both Completed and archived, or whose Project is
  archived?
- **Why it matters:** the mockup draws Completed and Archived side by side and has no badge for an
  archived Project. The delivered Attention Comparison directly above shows one badge for the same
  Goal: Project archived, else Archived, else Completed. BR-010 calls status and archive independent.
- **Recommended:** the one badge of the comparison, so the same Goal reads the same in both tables.
- **Answer:** "One badge, as the comparison (Recommended)"
- **Decision:** One state badge per Goal, by the rule of the Attention Comparison: Project archived,
  else Archived, else Completed; none for an Active Goal (`planGoalState`, `GoalStateBadge`).

## Decisions

- C1 (Q1): below `lg` the Priority badge stands under the Goal name beside the Project; the Priority
  column and the progress bar appear from `lg`; Project is a line under the name below `xl`, the
  two times are lines below `sm`, the Progress percentage is always shown.
- C2 (Q2): a Goal carries one state badge, by the rule of the Attention Comparison (Project
  archived, else Archived, else Completed); the mockup's two badges side by side are not drawn.

## Assumptions

- None.

## Out of scope

- The Previous Week status badge and banner (US-07-07-web); Needs Review in this section (D-07-08).
- Opening Add Contribution from a row (US-07-04-web); the Insights section (US-07-05-web).
- Sorting or filtering the rows: the plan order of the api stands (R1).

## Needs an ADR

- None.

## Spec checklist

- Placement after `ComparisonSection` in `DashboardSections`, following its version choice (R7);
  heading "Focus Goals (v‹n›)" naming the table (R6); explaining line per period (R5).
- `getDashboard`: `priority`, `progress`, `allTimeMinutes` added to the type and checked; a wrong
  shape is the Load error; no second copy of the Priority list.
- Table per README → Tables: columns Goal, Project, Priority, This week / That week (R4), All time,
  Progress; the breakpoints of C1 for each column and its value under the name when hidden.
- One state badge per C2; none for an Active Goal (R2).
- Durations with `formatDuration`, "0 min" for none (R3); all-time the same in both versions.
- Name link to Goal Details (AC-4); no clickable row.
- UI states: loading skeleton card in `DashboardFallback` (D-07-06, R8); no plan → not rendered
  (R9); Previous Week (R11).
- `en` + `uk` keys under `dashboard`, reusing the existing column names.
- Accessibility row with the keyboard path; browser checks (ADR-021) for the keyboard path and for
  no horizontal scroll and no cut-off column at 320 px and 768 px, `en` and `uk`; existing browser
  specs keep their links scoped to one table.

## Story changes

Edits to story.md, applied after confirmation:

- AC-1 changed to:

  - **AC-1** Given a confirmed plan, then the Focus Goals section, under the Attention Comparison,
    lists every Goal of the chosen version, Completed and archived ones with the one state badge of
    the Attention Comparison (Project archived, else Archived, else Completed), with Project, Priority
    and manual Progress, each readable at every width from 320 px; Planned and Actual are not
    repeated, and no Progress of a Project is shown. _(AD-AC-04, 22; FR-036; D74; ONB-06; C1, C2)_

- UI line: after "Corrections: …" added "Clarification C1 (Priority under the name below `lg`), C2
  (one state badge) win over the mockup."
