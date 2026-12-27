---
artifact_type: clarification
story: US-08-05-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-27T16:03:46Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-08/US-08-05-web/story.md, version: 2 }
---

# US-08-05-web — Clarification

## Questions

### Q1 [design] — The By goal table below 640 px

- **Status:** answered
- **Question:** How is the By goal table built below 640 px, where the mockup puts the name of a Goal
  above its seven cells?
- **Why it matters:** The approved mockup draws it with `div` roles. Foundations → Tables asks for a
  native table whose parts keep their table display, and names the Plan form as the one exception. Both
  cannot hold. The width is also tight: at 320 px a cell is about 30 px wide, and four digits ("1,440")
  at the mockup's text size need more. Such a cell is possible, in Other goals too (BR-012: up to 1440 per
  entry, several entries a day).
- **Recommended:** A native table that keeps its display from 640 px and stacks below it as the mockup
  draws, each part with its explicit table role, as the Plan form does: a second, named exception, to be
  written into the README at acceptance. Below 640 px the numbers are smaller, so that four digits fit.
  The alternative without an exception is the name above the cells at every width, which leaves the
  mockup from 640 px on.
- **Answer:** "Stack below 640 px (Recommended)" — chosen from: stack below 640 px / name above cells at every width / hide columns, muted line.
- **Decision:** C1 — a native table that keeps its table display from 640 px; below 640 px it stacks as the mockup draws (the name of a Goal above its seven cells), each part with its explicit table role, as the Plan form does. The numbers are smaller below 640 px so that four digits ("1,440") fit at 320 px. It is a second named exception to Foundations → Tables, written into `docs/design/README.md` at acceptance.

### Q2 [design] — Steps and scale of the Other goals row

- **Status:** answered
- **Question:** Do the cells of Other goals take the blue steps like the cells of a Goal, and does its
  largest cell set the top of the scale?
- **Why it matters:** The mockup does not draw this row. It holds the sum of several Goals, so it can be
  the largest number and make the cells of the single Goals lighter.
- **Recommended:** Yes to both. One rule for the whole grid: the same number has the same step
  everywhere. When Other goals is switched off, the scale fits the Goals that stay (R2).
- **Answer:** "Yes to both (Recommended)" — chosen from: yes to both / steps, but outside the scale / no tint for Other goals.
- **Decision:** C2 — the cells of Other goals take the same blue steps as the cells of a Goal, and the largest cell shown, Other goals included, is the top of the scale. With Other goals switched off the scale fits the Goals that stay (R2).

### Q3 [states] — The filter after a background re-read

- **Status:** answered
- **Question:** The page re-reads itself when its data change elsewhere. Does the filter stay then?
- **Why it matters:** The order of the Goals can change, a Goal can appear, and a Goal can move into or
  out of Other goals. The epic fixes only a reload of the page (AC-5).
- **Recommended:** The view and the filter stay. A switched-off Goal stays off wherever it moves in the
  order, a new Goal is shown, and Other goals keeps its own state, whichever Goals are in it.
- **Answer:** "They stay (Recommended)" — chosen from: they stay / reset on a re-read / stay, reset if the Goals change.
- **Decision:** C3 — the view and the filter outlive a background re-read of the page. A switched-off Goal stays off wherever it moves in the order (the state is held by Goal, not by position); a Goal new to the week is shown; Other goals keeps its own on/off state whichever Goals are in it. Only a reload resets (AC-5).

## Decisions

- C1 (Q1): the By goal table is a native table from 640 px and stacks below it with explicit table
  roles, as the Plan form; smaller numbers below 640 px; a second named exception to Foundations →
  Tables, promoted to `docs/design/README.md` at acceptance.
- C2 (Q2): Other goals takes the blue steps and can set the top of the scale; one rule for the grid.
- C3 (Q3): the view and the filter outlive a background re-read; the state is held by Goal; a new
  Goal is shown; Other goals has its own state.

## Assumptions

- A1: the repository answers R1–R14 of `context.md` stand; the human was shown them and vetoed none.

## Out of scope

- A total row or column, links or badges in the grid (R13).
- Keeping the view or the filter in the URL or across a reload (epic §5.3, AC-5).
- Any change to the cards, the attention comparison or Goal Progress (WR-AC-57).

## Needs an ADR

- None.

## Spec checklist

- Components and their homes: the view pills, the By goal table, the chips with Select all; state as
  page state (R12), held by Goal (C3).
- The table: native, named by the section heading (R8), `th scope="col"` days, `th scope="row"`
  Goal; the stacked form below 640 px with explicit roles and the smaller numbers (C1); cell text,
  its accessible text and "–" (R1); the five steps and the scale, Other goals included (R2, C2).
- The filter: what it changes in By day (axis, totals, day names: R3) and in By goal (rows, scale);
  colours kept by first position (trap "The index is the colour"); no Goal selected (R4); Select all
  with `keepFocus` (R7); the chip look in one home, `aria-pressed` (R5); contrast (R14).
- Other goals: one row and one chip, last, grey dot, sums per day (R11); exactly nine Goals (R10);
  repeated names with the Project, judged among all Goals of the week (R9, D-08-19).
- Re-read behaviour (C3) and reload behaviour (AC-5).
- Strings `en` + `uk` (the texts the packet lists); formatting through `features/i18n` in the
  browser (ADR-020).
- Accessibility row: the Tab order of R6 and where the focus is after each step; browser checks at
  320 px in `en` and `uk` for each UI state, with a four-digit cell (ADR-021).
- The existing tests the new buttons break (trap "Every button of the section counts as a day").
- Promotion at acceptance: the second exception in Foundations → Tables (C1).

## Story changes

Edits to story.md, applied after the confirmation ("yes"):

- AC-1 changed to: Given Weekly Attention, when By goal is chosen, then a table of Goals and days
  shows the time of each cell, also as a step of one hue, and "–" for a day without time; below
  640 px the name of a Goal stands above its seven cells and the table keeps its table roles.
  _(WR-AC-56)_
- AC-4 changed to: Given more than eight Goals, then the ninth and further ones stand together as
  Other goals in both views, as one row and one chip whose cells take the same steps and scale as
  a Goal's, and are switched off and on together. _(WR-AC-57)_
- AC-5 changed to: Given a chosen view or filter, then the URL does not change, a background
  re-read of the page keeps them, and a reload opens By day with every Goal. _(epic §5.3)_
- Note replaced ("The mockup does not draw Other goals…"): Other goals in the By goal grid and the
  chips is settled in clarification.md (C2; context R11).
