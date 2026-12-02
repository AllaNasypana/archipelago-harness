---
artifact_type: clarification
story: US-00-19-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-02T09:48:07Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-00/US-00-19-web/story.md, version: 2 }
---

# US-00-19-web — Clarification

## Questions

### Q1 [design] — Focus-ring offset of the Priority option card

- **Status:** answered
- **Question:** The Priority option card (`priority-field.tsx`) has its own focus ring with
  `ring-offset-2`. It takes the new color through the token. Does its offset become 1px too?
- **Why it matters:** yes → `priority-field.tsx` changes (one class), the Promote at
  HUMAN_ACCEPTANCE adds the Priority card strings in `epic-02-projects/projects.js` and
  `epic-03-goals/goals.js`, and the Goal forms copy it; no → the card keeps a 2px gap that differs
  from every button and link.
- **Recommended:** yes, 1px: one ring look on every focusable control is what D-03-11 aims at, and
  the card already uses the same `ring-2 ring-ring` pair. The card keeps its own classes
  (`has-focus-visible` on the label) rather than taking `focus-ring`.
- **Answer:** "Yes, 1px (Recommended)"
- **Decision:** The Priority option card's ring offset becomes 1px (`has-focus-visible:ring-offset-1`);
  the card keeps its own classes and does not take `focus-ring`. Recorded as D-03-12.

## Decisions

- D-03-12 (Q1): the Priority option card takes the 1px ring offset — recorded in the epic's
  decisions.md; resolves the item D-03-11 left open.

## Assumptions

- None.

## Out of scope

- `docs/design/` (the `_shared/mockup.js` copy and the Priority card strings in
  `epic-02-projects/projects.js`, `epic-03-goals/goals.js`): a Promote item at HUMAN_ACCEPTANCE,
  not a story file (D-03-11, D-03-12).
- `field-focus` and the inputs (AC-4); `--primary` and everything drawn in it (AC-2).
- `globals.css` base outline color (`outline-ring/50`): changes with the token, not edited.
- Proving the visible ring in a browser: the keyboard pass of US-00-18-ops (D-03-09).

## Needs an ADR

- None.

## Spec checklist

- Tokens: `--ring` `#cf6a36` with its new comment in `theme.css`; `--primary` unchanged.
- Utility: `focus-ring` body with `ring-offset-1`; `outline-hidden` kept for forced colors; `link`
  and every `focus-ring` user reach it without edits.
- Priority option card: `ring-offset-2` → `ring-offset-1` in `priority-field.tsx`, own classes kept;
  the test that asserts it (and any existing spec that asserts the old class).
- `theme.spec.ts`: the two `ring` value assertions move to `#cf6a36` (R1); one ≥ 3:1 row per
  surface name of AC-3, aliases included (R2, R3); the `focus-ring` body assertion (R4).
- What jsdom cannot prove (visible ring, no ring on mouse click) and where it is proved (R4).
- `field-focus` and its specs unchanged (AC-4).
- Pattern docs: 9a Focus row, 9 "two oranges" bullet and `focus-ring` example; whether 9a or 9
  mention the option card's ring.
- UI states, strings, routes, BFF calls: none (R6). Promote list for HUMAN_ACCEPTANCE (R7, D-03-12).

## Story changes

Edits to story.md, applied after confirmation:

- Frontmatter: `epic_refs` gains `D-03-12`.
- AC-1 gains a sentence: "Given the Priority option card, when one of its options gets keyboard
  focus, then the card shows the same 2px ring in `--ring` with a 1px offset (was 2px), from its
  own classes. _(D-03-12)_"
- Notes, scope line changed to: "web foundation, `src/styles/`, `docs/patterns/` and
  `features/projects/components/priority-field.tsx` (one class); no new strings."
- Notes, the "Open for CLARIFICATION: …" sentence replaced by: "The Priority option card
  (`features/projects/components/priority-field.tsx`) keeps its own
  `has-focus-visible:ring-2 ring-ring` classes and its offset becomes 1px too (D-03-12)."
- Notes, the mockups sentence gains: "with the Priority card strings in
  `epic-02-projects/projects.js` and `epic-03-goals/goals.js` (D-03-12)".
