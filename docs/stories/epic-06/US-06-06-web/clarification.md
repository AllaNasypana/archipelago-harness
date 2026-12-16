---
artifact_type: clarification
story: US-06-06-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-16T18:55:54Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-06/US-06-06-web/story.md, version: 2 }
---

# US-06-06-web — Clarification

All answers were picked from options shown to the human; the quoted label is the option chosen.

## Questions

### Q1 [design] — Row layout below `sm`

- **Status:** answered
- **Question:** Below `sm`, does a row stack (README Plan form, AC-4) or keep the table display
  (Foundations → Tables)?
- **Why it matters:** Decides AC-4, the markup of `PlanFormRow` and the 320 px check.
- **Recommended:** Keep table display with four narrow columns; amend AC-4 and the README line.
- **Answer:** "Keep table (Recommended)"
- **Decision:** Below `sm` the table keeps its native display with four narrow columns: handle,
  Goal (wraps, Project and Expected as muted lines under it), Planned, Remove.

### Q2 [states] — When the order commits

- **Status:** answered
- **Question:** While a row is picked up, does each arrow press change the form's order, or only
  the drop?
- **Why it matters:** Expected requests and flicker, the body if Confirm is pressed mid-move, tests.
- **Recommended:** Rows move visually; the committed order changes only on drop; Esc restores it
  with no request; a pointer drag commits on release.
- **Answer:** "Only on drop (Recommended)"
- **Decision:** The committed order, which keys Expected and builds the Confirm body, changes only
  on drop or pointer release. Esc restores the order with no request. Confirm pressed mid-move
  sends the last dropped order.

### Q3 [copy, a11y] — Announcements for drop, cancel and pointer drag

- **Status:** answered
- **Question:** What do a drop, a cancel and a pointer drag announce, and how long does the line
  stay?
- **Why it matters:** `en`/`uk` keys and the live-region tests (BR-032).
- **Recommended:** The strings under Decision, one polite `role="status"` line under the table,
  kept after a drop or cancel until the focus leaves the handle.
- **Answer:** "Use this wording (Recommended)"
- **Decision:** One polite `role="status"` line under the table is both the visible line and the
  live region; after a drop or cancel it stays until the focus leaves the handle. Numbers go
  through `formatInteger`.
  - Pick up and each move: the mockup "Moving …" line (`context.md` R5).
  - Drop, also after a pointer drag: `Dropped "{goal}": position {n} of {count}.` /
    `«{goal}» відпущено: позиція {n} з {count}.`
  - Cancel: `Move cancelled. "{goal}" is back at position {n} of {count}.` /
    `Переміщення скасовано. «{goal}» знову на позиції {n} з {count}.`

### Q4 [dependencies] — Drag-and-drop dependency

- **Status:** answered
- **Question:** May PLANNING add one drag-and-drop dependency, or is the reorder built on pointer
  events without one?
- **Why it matters:** PLANNING cannot ask; without an answer it may return `BLOCKED`.
- **Recommended:** Approve one, chosen and pinned at PLANNING, its announcements replaced by the Q3
  strings; no other dependency.
- **Answer:** "Approve one library (Recommended)"
- **Decision:** PLANNING may add one drag-and-drop library to `apps/web`, chosen and pinned there
  (the mockup note names dnd-kit sortable). Its built-in announcements are replaced by the Q3
  strings. No other new dependency.

### Q5 [states, a11y] — Handle states

- **Status:** answered
- **Question:** Handle while Confirm is pending; an arrow at the first or last place; the handle
  with one Goal?
- **Why it matters:** Component states and their tests.
- **Recommended:** `aria-disabled` while pending; no wrap, the line repeats the position;
  `disabled` with one Goal.
- **Answer:** "Yes, all three (Recommended)"
- **Decision:** While Confirm is pending the handle is `aria-disabled` and keeps focus. An arrow at
  the first or last place does not wrap and the line repeats the position. With one Goal the
  handle is `disabled`.

## Decisions

- C1 (Q1): native table display below `sm`, four columns, no stacking.
- C2 (Q2): the order commits on drop or pointer release only; Esc restores it with no request.
- C3 (Q3): drop and cancel strings as written; one visible line that is also the live region.
- C4 (Q4): one drag-and-drop library is approved; PLANNING chooses and pins it.
- C5 (Q5): handle `aria-disabled` while pending, no wrap at the ends, `disabled` with one Goal.

## Assumptions

- None.

## Out of scope

- Order-only save of a confirmed plan, its hint, the handle on Conflict: US-06-07-web.
- Leave guard: US-06-08-web. The carried draft's starting order: US-06-09-web.
- Real pointer and touch drag and the 320 px layout in a real browser: US-06-16-ops.

## Needs an ADR

- None.

## Spec checklist

- Handle column in `PlanForm` / `PlanFormRow`: name, help text, states (idle, picked up, pending,
  one Goal).
- Keyboard model (Space, Enter, arrows, Esc, Tab while picked up, the ends) and pointer / touch drag.
- Visual order while moving vs the committed order; effect on Expected and the Confirm body.
- The status line: content per step, live region, when it clears; `en` + `uk` keys.
- Column layout below `sm` with table semantics kept; what jsdom checks and what US-06-16-ops checks.
- README Plan form line ("Below `sm` a row stacks") contradicts C1: propose its amendment for
  promotion at HUMAN_ACCEPTANCE.

## Story changes

- AC-2 extended: the order changes only on drop; Esc restores it.
- AC-4 changed to: Given a width below `sm`, then the plan stays a native table with four columns —
  handle, Goal (Project and Expected under its name), Planned, Remove — with no horizontal page
  scroll at 320 px.
- Notes: one drag-and-drop dependency is approved (Q4), chosen and pinned at PLANNING.
