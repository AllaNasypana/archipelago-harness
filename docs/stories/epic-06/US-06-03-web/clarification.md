---
artifact_type: clarification
story: US-06-03-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-16T15:08:36Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-06/US-06-03-web/story.md, version: 2 }
---

# US-06-03-web — Clarification

## Questions

### Q1 [scope] — Create Weekly Plan and Edit Plan before their stories

- **Status:** answered
- **Question:** Until US-06-02-web and US-06-07-web wire them, are Create Weekly Plan and Edit
  Plan (a) real buttons with no action yet, or (b) the same buttons `aria-disabled`?
- **Why it matters:** AC wording, the tests, and whether a later story only adds a handler or also
  removes `aria-disabled`.
- **Recommended:** (a). The epic branch merges only after both stories, so no user sees an idle
  button, and the later stories only add a handler.
- **Answer:** "Real buttons, no action (Recommended)" (option picked)
- **Decision:** Both are enabled `<button type="button">` (Create `default`, Edit Plan `outline`)
  without an action; US-06-02-web and US-06-07-web add the handlers.

### Q2 [a11y] — Version and Needs Review badges: inside or beside the `h2`

- **Status:** answered
- **Question:** Mockup 08 puts the badges inside the `h2` that also names the card and the table.
  Keep that, or put them beside the `h2` in the heading row?
- **Why it matters:** the accessible names the tests query by (ADR-001) and what screen readers
  say for the table.
- **Recommended:** beside the `h2`, same look; heading and table stay "Weekly Plan".
- **Answer:** "Beside the h2 (Recommended)" (option picked)
- **Decision:** The badges stand beside the `h2` in the heading row, outside it; the accessible name
  of the card and the table is "Weekly Plan" only.

## Decisions

- C1 (Q1): Create Weekly Plan and Edit Plan are enabled buttons without an action in this story.
- C2 (Q2): Version and Needs Review badges are siblings of the `h2`, not part of its name; the look
  follows mockup 08.

## Assumptions

- None.

## Out of scope

- What Create Weekly Plan (US-06-02-web) and Edit Plan (US-06-07-web) open.
- The Carry Forward offer (US-06-09-web); Comparison and History content (US-06-10-web,
  US-06-11-web).

## Needs an ADR

- None.

## Spec checklist

- Server-only plan read in the Plan tab's gate: `session_*`, other failures → Load error (R1–R3).
- Branches by planning state: beyond range, plan, Empty, "No confirmed plan"; when each button is
  shown (R4, R5, C1).
- Read view: heading row with badges beside the `h2` (C2), confirmation line, table semantics and
  row order, Total and Not allocated footer, no Expected column (R6, R7, R9–R11).
- Inactive Goal badge precedence and the hint line; allocation unchanged (R8).
- `en` and `uk` keys; 320 px layout; loading state.
- Tests by role and accessible name, including the table named "Weekly Plan".

## Story changes

Edits to story.md, applied after confirmation:

- AC-1 changed: the version badge stands beside the "Weekly Plan" heading, not inside it.
- AC-4 changed: Create Weekly Plan is an enabled button without an action in this story; its action
  comes with US-06-02-web.
- AC-5 changed: Edit Plan is an enabled `outline` button without an action in this story; its
  action comes with US-06-07-web.
