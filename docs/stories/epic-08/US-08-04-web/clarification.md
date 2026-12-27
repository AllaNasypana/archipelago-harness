---
artifact_type: clarification
story: US-08-04-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-27T14:01:19Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-08/US-08-04-web/story.md, version: 2 }
---

# US-08-04-web — Clarification

## Questions

### Q1 [a11y] — Reaching a day without a mouse (blocking)

- **Status:** answered
- **Question:** How is a day reached without a mouse: (A) each of the seven days is a stop of Tab, or
  (B) the chart is one stop and the arrow keys move between the days? In both, a tap opens a day, a
  second tap or a tap elsewhere closes it, and Escape closes it.
- **Why it matters:** AC-2 and WR-AC-55 ask for the keyboard and an announcement but not the way. It
  decides the markup, what a screen reader says, the browser checks and the Tab order of the page.
- **Recommended:** A. §9a says everything works with Tab, Enter and Space; B needs an exception to it.
  Each day is a control whose name says the day, its total and the time of each Goal, so nothing
  depends on the tooltip being announced. The cost is seven stops before the comparison.
- **Answer:** "each day is its own Tab stop"
- **Decision:** Each of the seven days is a Tab stop (option A): a control whose accessible name says the day, its
  total and the time of each Goal. Enter, Space or a tap opens the day; a second tap, a tap elsewhere
  or Escape closes it. No arrow-key navigation.

### Q2 [a11y] — Goals with the same name (blocking)

- **Status:** answered
- **Question:** Two Goals of different Projects may have the same name (BR-008). How do the legend and
  the tooltip tell them apart?
- **Why it matters:** The mockup shows the name only, so two such Goals differ by colour alone, which
  NFR-005 and PRD §13 forbid. The By goal table, the README's other answer to weak colours, comes only
  with US-08-05-web and would have the same two names.
- **Recommended:** Add the Project name after the Goal name only where the name occurs more than once
  among the Goals of the week; every other Goal looks as in the mockup.
- **Answer:** "add the Project name only where the name repeats"
- **Decision:** The legend and the tooltip add the Project name after the Goal name only for a Goal whose name
  occurs more than once among the Goals of the week; every other Goal shows its name alone.

### Q3 [acceptance] — Other goals in the tooltip of a day (blocking)

- **Status:** answered
- **Question:** With more than eight Goals, does the tooltip of a day show one row Other goals with
  their sum, or a row for each of them?
- **Why it matters:** WR-AC-55 says the times "by Goal" can be read, WR-AC-57 that the ninth and
  further ones "are shown together". The mockup draws neither.
- **Recommended:** One row with the sum, last, as the segment and the legend show it. With a
  confirmed plan the week's time of each Goal stays readable in the Attention Comparison; without a
  plan the page has no other place for it until the By goal view, which groups them too.
- **Answer:** "one row "Other goals" with their sum"
- **Decision:** With more than eight Goals the tooltip of a day shows one row Other goals with the sum of the ninth
  and further Goals that day, last, as the segment and the legend show them; no row per such Goal.

### Q4 [design] — The grey of Other goals

- **Status:** answered
- **Question:** Which grey is Other goals? The README gives eight colours and no value for it.
- **Why it matters:** It becomes a token in `theme.css` with an expectation in `theme.spec.ts`.
- **Recommended:** `#868e96`, the grey of the field border: 3.32:1 on white, so it reaches 3:1, in a
  chart token of its own.
- **Answer:** "yes, #868e96 in its own chart token"
- **Decision:** Other goals is `#868e96`, added to `theme.css` as a chart token of its own (not the field-border
  token), with its expectation in `theme.spec.ts`.

### Q5 [copy] — Texts for Other goals and the legend

- **Status:** answered
- **Question:** Are these texts right: "Other goals" / "Інші цілі", and "Goals" / "Цілі" as the name of
  the legend for a screen reader, with no visible heading?
- **Why it matters:** The mockup has no text for Other goals, and its heading "Goals shown" belongs to
  the filter of US-08-05-web.
- **Recommended:** Yes, both.
- **Answer:** "yes, both texts are right"
- **Decision:** "Other goals" / "Інші цілі" for the grouped Goals; the legend has no visible heading and the
  accessible name "Goals" / "Цілі".

## Decisions

- C1 (Q1): each of the seven days is a Tab stop, a control named with the day, its total and the time
  of each Goal; Enter, Space or a tap opens it, a second tap, a tap elsewhere or Escape closes it.
- D-08-19 (Q2, Q3, Q4, Q5): a Goal whose name repeats among the Goals of the week shows its Project
  after its name; the ninth and further Goals are one Other goals / «Інші цілі» item (segment, legend
  entry, one tooltip row with their sum) in `#868e96`, a chart token of its own — recorded in the
  epic's decisions.md, it binds US-08-05-web.
- C2 (Q5): the legend has no visible heading; its accessible name is "Goals" / "Цілі".

## Assumptions

- A1 (Q1): the seven added Tab stops before the Attention Comparison are accepted; the existing
  browser checks of the Tab order on the week page change with them.
- A2 (Q2): the accessible name of a day names a repeated Goal with its Project too.

## Out of scope

- The By day / By goal switch, the By goal grid, the filter chips and Select all (US-08-05-web).
- Arrow-key navigation between the days.
- A row per Goal beyond the eighth in the tooltip.

## Needs an ADR

- None.

## Spec checklist

- Place of the section on the week page (between the cards and the comparison), pending and
  finalized; not drawn when `weeklyAttention` is `[]`; loading and error are the page's (R1, R13).
- The Recharts version pinned, with `react-is`; no animation of size or position (R8); how the chart
  renders in jsdom and on the server.
- The chart: a bar per day, segments in the api's order, the axis in whole hours (R2, R5, R6, R7).
- The day control (C1): markup, accessible name, Tab order, Enter / Space / tap, Escape, the tooltip
  card with the long weekday, the Goal rows and Total; a day without time.
- The legend: a plain list named "Goals" / "Цілі" (C2), colour mark plus name; the Project name for
  repeated names, in the legend, the tooltip and the day's name (D-08-19, A2).
- More than eight Goals: one Other goals segment, legend entry and tooltip row with the sum (D-08-19).
- Tokens in `theme.css`: the eight Goal colours, the five grid steps, `#868e96` for Other goals, with
  `theme.spec.ts`.
- `en` and `uk` keys (R11, Q5); durations and weekdays through `features/i18n`.
- 320 px in `en` and `uk` without horizontal scroll; browser checks of the keyboard and the width
  (ADR-021), and the two existing Tab-order checks that gain seven stops.

## Story changes

Edits to story.md, applied after confirmation:

- AC-2 changed to: Given the By day chart, then each of the seven days is a Tab stop named with the
  day, its total and the time of each Goal; when the day is under the pointer, or opened with Enter,
  Space or a tap, then its times by Goal and their total are shown, and Escape, a second tap or a tap
  elsewhere closes them. _(WR-AC-55; NFR-005)_
- AC-3 changed to: Given up to eight Goals with time, then each has its own colour of the approved
  order and a legend names it, with the name of its Project where the Goal name repeats in the week;
  from the ninth on they are shown together as Other goals: one grey segment, one legend entry and
  one tooltip row with their sum. _(WR-AC-57; NFR-005; README → EPIC-08; D-08-19)_
- `epic_refs` gains D-08-19.
