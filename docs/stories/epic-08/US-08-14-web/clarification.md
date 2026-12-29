---
artifact_type: clarification
story: US-08-14-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-28T17:43:37Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-08/US-08-14-web/story.md, version: 2 }
---

# US-08-14-web — Clarification

## Questions

### Q1 [design] — Row layout below 640 px and table semantics (blocking)

- **Status:** answered
- **Question:** How is a row laid out below 640 px, and is the view a table?
- **Why it matters:** The README puts the name on the left, the track in the middle and the Change on the
  right. At 320 px the three do not fit side by side with a long name. NFR-005 asks for a semantic table
  of data, and Foundations → Tables lets only two named tables change their display.
- **Recommended:** One table with the columns Goal, Progress and Change, named by the section heading. From
  640 px the three stand side by side. Below it the name and the Change share the first line and the
  track takes the full width under them, each part with its explicit table role, as By goal does. A screen
  reader reads the Progress cell as "Start 20%, End 35%"; the drawing is hidden from it. At acceptance
  the README names Goal progress beside By goal in that exception.
- **Answer:** "yes, accept this layout"
- **Decision:** Goal progress is one table (Goal, Progress, Change) named by the section heading; side by side
  from 640 px; below it the name and the Change share the first line and the track is full width under
  them, each part with its explicit table role, as By goal. The Progress cell reads "Start 20%, End 35%"
  and the drawing is hidden from assistive technology. The README exception names Goal progress beside By
  goal at acceptance.

### Q2 [navigation] — Link and badge on the Goal name (blocking)

- **Status:** answered
- **Question:** Does the name stay a link to Goal Details, with the badge Completed or Archived, as in the
  removed table?
- **Why it matters:** The README lists the parts of a row and names neither; By day and By goal have neither.
  Without them the page loses something delivered, and the view has no Tab stop of its own.
- **Recommended:** The name alone, as the README describes the row and as the other two views have it. The
  Attention Comparison under it links every planned Goal and every Goal with time, with the badge of a
  planned one; only a Goal outside the plan with a progress update and no time has no link left on the
  page.
- **Answer:** "name alone, no link and no badge"
- **Decision:** The Goal name in a row of Goal progress is plain text: no link to Goal Details and no
  Completed or Archived badge. The view adds no Tab stop beyond the view pills. A Goal outside the plan
  with only a progress update and no time has no link on the week page; accepted.

### Q3 [design] — Place of the percents and the single dot (blocking)

- **Status:** answered
- **Question:** Where do the two percents stand when Start and End are close or at an end of the track, and
  how does the single dot of equal values look?
- **Why it matters:** At 320 px the track is about 250 px wide, so 40% and 42% are 5 px apart: percents
  above their own dots would overlap, and those at 0% and 100% would leave the track.
- **Recommended:** The lower value stands to the left of its dot and the higher to the right of its dot,
  whichever is Start, with room kept at both ends of the track for "0%" and "100%". Equal values are one
  filled, muted dot with one percent to its right. The dots take the colour of their line; those of the
  legend are muted. The guides at every 25% carry no numbers, since each dot has its percent.
- **Answer:** "yes, accept this placement"
- **Decision:** The lower percent stands to the left of its dot and the higher to the right of its dot,
  whichever is Start; the track keeps room at both ends for "0%" and "100%". Equal values are one
  filled, muted dot with one percent to its right. The dots take the colour of their line; the dots of
  the legend are muted. The guides at every 25% carry no numbers.

### Q4 [copy] — Description under the title

- **Status:** answered
- **Question:** What does the line under the title say in this view?
- **Why it matters:** The text for a week with a plan names the Original Plan, which is no longer true
  (story, Notes). The text for a week without a plan is still right.
- **Recommended:** One text for both cases, so the view does not depend on the plan:
  - `en`: "The progress of each goal from the start to the end of that week, not its progress today. The
    goals are those of the Current Plan and those with time recorded or progress updated in that week."
  - `uk`: «Прогрес кожної цілі від початку до кінця того тижня, а не її прогрес сьогодні. Це цілі
    поточного плану й цілі, на які того тижня записано час або оновлено прогрес.»

  If a week without a plan should not mention one, its second sentence starts "The goals are those with
  time recorded …" / «Це цілі, на які того тижня записано час …», at the price of two texts.
- **Answer:** "one text for both cases with this wording"
- **Decision:** The Goal progress view has one description, the same with and without a plan, in the
  recommended `en` and `uk` wording above. The two texts of the removed table go.

## Decisions

- C1 (Q1): Goal progress is one table with the columns Goal, Progress and Change, named by the section
  heading. From 640 px the three stand side by side; below it the name and the Change share the first
  line and the track takes the full width under them, each part with its explicit table role, as By goal.
  The Progress cell reads "Start 20%, End 35%"; the drawing is hidden from assistive technology.
- C2 (Q2): The Goal name is plain text: no link to Goal Details, no Completed or Archived badge. The view
  adds no Tab stop beyond the view pills.
- C3 (Q3): The lower percent stands left of its dot, the higher right of its dot, whichever is Start; the
  track keeps room at both ends for "0%" and "100%". Equal values are one filled, muted dot with one
  percent to its right. Dots take the colour of their line; the legend's dots are muted. The guides at
  every 25% carry no numbers.
- C4 (Q4): One description for the view, with and without a plan, in the wording of Q4 (`en`, `uk`).

## Assumptions

- None.

## Out of scope

- A link to Goal Details and a status badge in this view (C2).
- Numbers on the 25% guides (C3).
- The chips, the palette, the cut names and the count of named Goals in By day and By goal (US-08-15-web,
  context R11).
- A second description for a week without a plan (C4).

## Needs an ADR

- None.

## Spec checklist

- Route and section: the week page, Weekly Attention; the third pill and its place; no new endpoint or BFF
  route (context: Existing code).
- Components: what is added, changed and removed (the Goal Progress table, its title id, its texts, the
  third section skeleton, context R9).
- The row: name, Project under a repeated name judged among the Goals of `progress`, track, guides, dots,
  line, percents (C3), Change; tones for a rise, a fall and 0 pp, with a fall in red and its minus sign;
  no row hover.
- Table semantics and the layout from and below 640 px (C1); the accessible text of the Progress cell; the
  legend of the two dots.
- Name as plain text (C2); the keyboard path of the three pills, with where the focus is after each step.
- The view state: three views instead of a boolean; the chips and Select all hidden; the filter kept; no
  "No goal is selected." in this view; re-read and reload (context R4, R5).
- UI states: a pending and a finalized week, a week without recorded time, a rise, a fall, 0 pp, equal
  values, 0% and 100%, close values, long names, every Goal of the review.
- Strings: `en` and `uk` keys added, reused and removed; the description of C4; formats through
  `features/i18n`.
- Tests: the existing specs and browser checks the story makes wrong (context); browser checks at 320 px
  in `en` and `uk` and the keyboard path (ADR-021).
- Promote at acceptance: `docs/design/README.md` → Foundations → Tables names Goal progress beside By
  goal in the exception (C1).

## Story changes

Edits to story.md, applied after confirmation ("yes, confirm and apply the story changes"):

- AC-2 changed to: Given a rise, then its line and Change are blue; given a fall, then both are red and
  the Change keeps its minus sign; 0 pp is muted. The view is a table named by the section heading with
  the columns Goal, Progress and Change, and the name, Start, End and Change of every row can be read
  without the drawing and its colours. _(WR-AC-58; NFR-005)_
- AC-5 changed to: Given a 320 px viewport in `en` and in `uk`, long names and every Goal of the review,
  then the name and the Change share the first line of a row with the track under them, the percents
  neither overlap nor leave the track, the view is readable and the page has no horizontal scroll; the
  three views are chosen by keyboard. _(NFR-005, NFR-006; BR-032)_
- Notes added: The name of a Goal in this view is plain text, with no link to Goal Details and no status
  badge.
- Notes added: The view has one description, the same for a week with and without a plan.
