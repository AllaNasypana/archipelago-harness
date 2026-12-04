---
artifact_type: clarification
story: US-03-12-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-04T13:41:26Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-03/US-03-12-web/story.md, version: 2 }
---

# US-03-12-web — Clarification

## Questions

### Q1 [a11y] — Text contrast of the Overdue badge

- **Status:** answered
- **Question:** `badge-warning` (`text-warning` `#d97706` on `bg-warning-soft` `#fef6e7`) measures
  2.97:1, below the 4.5:1 that pattern 09a and NFR-005 require for text. What does this story
  ship: (a) the badge as it is, the gap recorded for EPIC-11; (b) a darker `--warning` token for
  every use; (c) a badge-only text token used by `.badge-warning`, which also fixes the P2
  Priority badge?
- **Why it matters:** It decides whether the story touches `theme.css`, `components.css` and
  `theme.spec.ts`, whether the P2 badge changes on the Projects and Goals pages, and whether
  AC-1 can claim AA for the new badge.
- **Recommended:** (c): a new piece of status text should not ship in a pair known to fail AA,
  and a badge-only token leaves banners, toasts and icons (which meet 3:1 as non-text) alone.
- **Answer:** "Окремий токен для бейджів (Recommended)"
- **Decision:** `.badge-warning` text uses a badge-only token at 4.5:1 or more on
  `--warning-soft`; `--warning` stays (D-03-35).

## Decisions

- D-03-35 (Q1): warning badges get their own text color; `--warning` is unchanged; the pair is
  asserted in `theme.spec.ts` — recorded in the epic's decisions.md.

## Assumptions

- A1 (Q1): the token's value is `#b45309` (4.67:1 on `#fef6e7`, the value the question named)
  unless the spec finds it does not reach 4.5:1; its name is the spec's choice.
- A2: the repository answers R1–R9 of `context.md` stand; the owner vetoed none.

## Out of scope

- The text contrast of `.badge-success` (2.99:1): EPIC-11 accessibility gate.
- Any change of `--warning`, of warning banners, toasts or state icons.
- An Overdue badge in the Goals list, in the title badges or on Edit Goal (D-03-34, R4, R5).
- Updating the mockup copies (`_shared/mockup.js`): next mockup sync.

## Needs an ADR

- None.

## Spec checklist

- The Details read: its own type and body check with required `overdue: boolean` (a missing or
  non-boolean value is the load Error state, R2); the list read and its `Goal` type unchanged.
- The Overdue badge: component and file role, `badge badge-warning`, `Clock` icon `aria-hidden`,
  text from messages; shown only for `overdue === true`, next to the Deadline value; no date or
  status logic in the web (R1, R3, R5).
- The Deadline row as a wrapping inline row, with one home for the class set that
  `goal-details.tsx` already repeats (pattern 9).
- The badge text token (D-03-35): name, value, where `.badge-warning` uses it, the `theme.spec.ts`
  pair at 4.5:1; the visible change of the P2 badge named.
- Strings: the `en` "Overdue" and `uk` "Прострочено" key under `goals.details`.
- Tests: badge shown / not shown by the flag; `en` and `uk` text; the adapter rejects a body
  without `overdue`; existing specs whose fixtures need `overdue`.
- The manual 320 / 360 / 640 / 1024 / 1440 px check in `en` and `uk` for HUMAN_ACCEPTANCE (R8).

## Story changes

- AC-1 changed to: Given a Goal the api reports as Overdue, then Goal Details shows an "Overdue"
  badge (`badge-warning` with a clock icon) next to the Deadline; the label carries the meaning,
  not the color, and the badge text reaches 4.5:1 on its background. _(FR-021, NFR-005, D-03-35)_
- `epic_refs` gains `D-03-34` and `D-03-35`.
