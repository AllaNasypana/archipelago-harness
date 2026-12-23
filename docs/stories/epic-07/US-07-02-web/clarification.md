---
artifact_type: clarification
story: US-07-02-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-23T13:55:58Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-07/US-07-02-web/story.md, version: 2 }
---

# US-07-02-web — Clarification

## Questions

### Q1 [design] — Needs Review: total only or inactive Goals too (blocking)

- **Status:** answered
- **Question:** Does Needs Review on the Dashboard follow the total only, or also inactive Goals?
- **Why it matters:** BR-019 (D44) and epic §4 also mark the Current Plan of the current week while
  it holds an inactive Goal; AC-2 and the mockup know only a total below 100%. The Dashboard answer
  has no such flag, and the web cannot derive it: a Goal completed in the plan's own week is exempt,
  and the answer has no completion time. The Original version and past weeks are marked by their
  total in any case. Options: (a) total only; (b) for the current week also read
  `GET /focus/plans/{week}`, which has `needsReview` and its reasons: a second request that can
  start only when the first has given the Monday; (c) add the flag to the Dashboard answer in an
  api story first. With (b) or (c) a plan of 100% is marked too, so the reason must be shown.
- **Recommended:** (a), as an explicit owner decision, because it narrows where the BRD rule is
  shown. The badge stands in the Total row and explains that number; the inactive Goals have their
  own badges in the rows; the full mark with its reasons is on Weekly Focus, one click away, and
  the Comparison tab there shows no mark either.
- **Answer:** "(a) Лише сума (рекомендую)" (option picked, 2026-12-23).
- **Decision:** On the Dashboard, Needs Review follows the Planned total of the chosen version only (below 100%); an inactive Goal does not mark it. Recorded as D-07-08.

### Q2 [states] — The section without a plan (blocking)

- **Status:** answered
- **Question:** What does the section show without a plan until US-07-06-web and US-07-07-web?
- **Why it matters:** The mockup's block has Create Weekly Plan and a link to the week's
  Contributions, which AC-4 does not name. Its text for the current week starts "Time is recorded
  this week", which is false for a new account with 0 min; the Empty Dashboard that replaces the
  section there comes with US-07-06-web.
- **Recommended:** The heading, the two disabled pills and the block with title and text, no link
  or button. Current week: "No weekly plan" with the mockup's text when time is tracked, and "There
  is no confirmed plan to compare with yet." when none is. Previous Week: "No confirmed plan" with
  the mockup's text.
- **Answer:** "Блок без дій (рекомендую)" (option picked, 2026-12-23).
- **Decision:** Without a confirmed plan the section shows its heading, the two disabled pills and a block with a title and a text, no button and no link. Current week: "No weekly plan" with the mockup's text when time is tracked, and "There is no confirmed plan to compare with yet." when none is; Previous Week: "No confirmed plan" with the mockup's text.

### Q3 [design] — State badge of a Goal row (non-blocking)

- **Status:** answered
- **Question:** Which state badge does a Goal row show: one, as on Weekly Focus, or Completed and
  Archived together, as the mockup's code can draw?
- **Why it matters:** Weekly Focus shows the first of Project archived, Archived, Completed. AC-1
  says "its Completed or Archived badge". It decides whether the row header cell is shared as is.
- **Recommended:** One, as on Weekly Focus, so a Goal reads the same on both pages.
- **Answer:** "Один, як на Weekly Focus (рекомендую)" (option picked, 2026-12-23).
- **Decision:** A Goal row shows one state badge, the first of Project archived, Archived, Completed, as on Weekly Focus; the row header cell is shared as is.

### Q4 [copy] — "That week" on the Previous Week (non-blocking)

- **Status:** answered
- **Question:** Do the section's lines say "that week" on the Previous Week?
- **Why it matters:** The mockup's description ("all the time recorded this week") and its line
  without time ("No time is recorded for this week yet") are the same for both periods.
- **Recommended:** Yes, "that week" / «того тижня», and no "yet", as the owner decided for the
  Tracked Time line (US-07-01-web, C4).
- **Answer:** "Так, «that week» (рекомендую)" (option picked, 2026-12-23).
- **Decision:** On the Previous Week the section's lines say "that week" / «того тижня» and drop "yet"; the Current Week keeps the mockup's wording.

### Q5 [a11y] — Disabled pills (non-blocking)

- **Status:** answered
- **Question:** Are the disabled pills real disabled buttons or plain text that looks disabled?
- **Why it matters:** The mockup draws a `span` with `aria-disabled`, which has no role; §9a
  wants an action to be a button.
- **Recommended:** Native disabled buttons: announced as unavailable and left out of the Tab order.
  The block under them says why.
- **Answer:** "Нативні disabled-кнопки (рекомендую)" (option picked, 2026-12-23).
- **Decision:** The disabled pills are native disabled buttons: announced as unavailable and out of the Tab order; the block under them says why.

## Decisions

- D-07-08 (Q1): the Dashboard marks Needs Review by the Planned total of the chosen version only; the
  mark for an inactive Goal (BR-019, D44) stays on Weekly Focus. Recorded in the epic's decisions.md.
- C1 (Q2): without a plan the section is heading, disabled pills and a title-and-text block with no
  action; the current week has a second text for 0 min tracked.
- C2 (Q3): one state badge per Goal row, in the order of Weekly Focus.
- C3 (Q4): "that week" / «того тижня» and no "yet" on the Previous Week.
- C4 (Q5): disabled pills are native disabled buttons.

## Assumptions

- None yet.

## Out of scope

- Create Weekly Plan and the Empty Dashboard (US-07-06-web); the link to the week's Contributions
  (US-07-07-web) (Q2).
- Needs Review for an inactive Goal on the Dashboard, a second request to `GET /focus/plans/{week}` and
  a flag in the Dashboard answer (D-07-08).

## Needs an ADR

- None.

## Spec checklist

- Route and placement: the section under the Summary Cards on the Dashboard page of US-07-01-web
  (AD-AC-04); its part of the loading skeleton (D-07-06); the page's one Load error (R10).
- The table: semantic table with a name, column headers and row headers (NFR-005); Goal rows with
  one state badge (C2), Planned, Actual with time, Δ; the Unplanned Attention row (R7); the Total
  with Needs Review by total only (D-07-08) and the rounding info button; no bars (R5); the layout
  below `sm` and no horizontal page scroll at 320 px (NFR-006).
- States: plan with time; plan without time (R6); no plan on the Current Week with and without
  tracked time and on the Previous Week (C1), with no action in the block.
- Version choice: when the pills are drawn (R2), their labels (R3), page state not URL, back to
  Current on a period change, kept over a background re-read (R9); what it drives: rows, the
  "Planned (vN)" column, Needs Review, the Focus and Unplanned cards; Tracked Time stays. Disabled
  pills are native disabled buttons (C4).
- The plan link in the page header: Edit Plan / View Plan, target and when it is absent (R8).
- The signed percentage-point style in `features/i18n` (R4, ADR-020); the two Δ colours with their
  contrast pairs, the sign readable without colour.
- What is shared with the Comparison tab of `focus` and where each part moves (R12).
- `en` and `uk` keys, with "that week" on the Previous Week (C3).
- Tests: component tests per state, View Plan and a Previous Week with a plan in component tests;
  browser checks at 320 px in `en` and `uk` and the keyboard path (R14, ADR-021).

## Story changes

Edits to story.md, applied after confirmation (version 1 → 2):

- AC-1 changed to:

  - **AC-1** Given a confirmed plan and tracked time, then the Attention Comparison table has a row
    per Focus Goal of the version, with one state badge as on Weekly Focus (the first of Project
    archived, Archived, Completed), Planned, Actual with its time, and Δ as a signed value in
    percentage points with one decimal ("+15.0 pp", "−10.0 pp", "0.0 pp"), its sign readable without
    the colour. _(AD-AC-14, 15, 17, 22, 23; BR-027; README → EPIC-07, Δ)_

- AC-2 changed to:

  - **AC-2** Given the table, then Unplanned Attention is a row that lists the Goals outside the
    version and has "—" as Δ, the Total carries Needs Review only while the Planned total of the
    chosen version is below 100% (an inactive Goal does not mark it, D-07-08), no row is adjusted to
    reach 100.0%, and an info button explains the rounding on hover, focus and tap. _(AD-AC-12, 44,
    48; BR-019, BR-025, BR-026; D-07-08)_

- AC-4 changed to:

  - **AC-4** Given a plan and no Contributions, then Planned is shown and Actual and Δ say No Actual
    Data; given no confirmed plan, then the pills are native disabled buttons and a block with a
    title and a text, without a button or a link, says that the week has no plan: "No weekly plan"
    on the Current Week, with its own text when no time is tracked, and "No confirmed plan" on the
    Previous Week, whose lines say "that week". _(AD-AC-24, 30; decision 24)_

- Notes: the sentence "For CLARIFICATION: BR-019 (D44) … below 100% only." is replaced by "For Needs
  Review see D-07-08: the Dashboard marks the total only."
