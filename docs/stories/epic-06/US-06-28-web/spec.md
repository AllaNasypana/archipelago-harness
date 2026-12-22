---
artifact_type: specification
story: US-06-28-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-22T12:18:55Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-06/US-06-28-web/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-28-web/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-28-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-15-web/spec.md, version: 2 }
---

# US-06-28-web — Merge the two icon-box classes of hint and notice lines

## Summary

One shared class, `.line-icon`, replaces `.notice-line-icon` and `.warning-icon`. It holds the icon
box only; each of the four callers adds its tone. A refactoring: the user sees and hears no change.

## Acceptance criteria

- **AC-1** Given the leading icon of the day-total warning, of a plan form notice line, of the
  inactive-Goal hint of a plan form row and of a Needs Review line, when the line shows, then the
  icon has the shared box (size, top offset, no shrink) and the tone of the Tones table: warning,
  success, or no color of its own, so it takes the color of its line. _(EPIC_REVIEW F5; NFR-007;
  BR-022; C1, C2)_
- **AC-2** Given the shared styles, then `.line-icon` is the only class that defines the icon box
  and it sets no color; `.notice-line-icon` and `.warning-icon` no longer exist. _(EPIC_REVIEW F5;
  AGENTS.md §5.2 Simplicity)_
- **AC-3** Given the four places, then their text, roles, field descriptions and announcements are
  unchanged and each icon stays `aria-hidden`. _(NFR-005; BR-032)_

## Out of scope

| Source | Why |
| --- | --- |
| Raw copies of the box in other hint and notice lines and in a `.readonly-field` | C1: they stay as they are |
| BR-022, §4.3, WF-AC-24 rules | when a warning shows is unchanged; only the class of its icon changes |
| BR-032 | no string is added or changed |
| NFR-005 verification (D65), NFR-006, ADR-021 Decisions 2 and 3 | no page or dialog is added or changed and no size changes: no browser row (Tests) |
| `09-styles.md` | edited at `HUMAN_ACCEPTANCE` (Promotion) |

## Design — web

| Section | Decision |
| --- | --- |
| Route, Form, Strings, BFF and data | none |
| UI states | none new; the four lines show in the same states |
| Design | no mockup; one class renamed and one removed, no new token |
| Accessibility | markup unchanged but for `className`; the text beside the icon carries the meaning (NFR-005) |

### Components

| File (under `apps/web/src/`) | Change |
| --- | --- |
| `styles/components.css` | `.notice-line-icon` becomes `.line-icon` with the same body, `mt-0.5 size-4 shrink-0`; its comment says it is the leading icon of a `.notice-line` or a `.hint-line` and that the caller adds the tone. `.warning-icon` and its comment are removed |
| `features/contributions/components/contribution-form-view/day-total-warning.tsx` | icon classes per Tones |
| `features/focus/components/plan-form/plan-notice-line.tsx` | `line-icon` in the existing `cn()`; `TONES` unchanged |
| `features/focus/components/plan-form/plan-form-row.tsx` | icon classes per Tones |
| `features/focus/components/week-tab-gate/plan-review-lines.tsx` | icon classes per Tones |

The name: the class serves both line types, so neither `notice` nor `warning` fits it.

### Tones

| Icon | Classes |
| --- | --- |
| `DayTotalWarning` | `line-icon text-warning` |
| `PlanNoticeLine` `warning` | `line-icon text-warning` |
| `PlanNoticeLine` `success` | `line-icon text-success` |
| `PlanNoticeLine` `destructive`, `neutral` | `line-icon`; the color comes from the line |
| `PlanFormRow` hint (retained or refused Goal) | `line-icon text-warning` |
| `PlanReviewLines`, each reason | `line-icon text-warning` |

`text-warning` stays; `--warning-text` is for badge text and non-decorative row cues (§9; context R3).

### Promotion (applied at `HUMAN_ACCEPTANCE`, not in IMPLEMENTATION)

In `apps/web/docs/patterns/09-styles.md`:

- Bullet "A muted hint line with a leading icon": from "the icon keeps" to the end of that sentence
  becomes "its icon uses `.line-icon` (next bullet)".
- Bullet "A notice line above a form's actions": its last sentence becomes "The leading icon of a
  notice line or a hint line uses `.line-icon` (`components.css`: `mt-0.5 size-4 shrink-0`); the
  caller adds the tone color (`text-warning`, `text-success`, `text-info`) or none, and the icon
  takes the color of its line. (US-06-28-web)"

## Tests

| Case | Level | The test asserts |
| --- | --- | --- |
| AC-1, AC-3: `DayTotalWarning` with a text | component | the icon's class list holds `line-icon` and `text-warning`; `aria-hidden` is already asserted by `day-total-warning.spec.tsx` "holds the sentence in the status and hides its decorative icon from assistive technology (AC-1)" |
| AC-1, AC-3: `PlanNoticeLine`, each of the four tones | component | the icon is `aria-hidden="true"` and holds `line-icon` with the tone class of the Tones table; for `destructive` and `neutral` it holds no `text-*` class |
| AC-1, AC-3: hint of a plan form row with a retained inactive Goal | component | the icon in the hint's own line is `aria-hidden="true"` and holds `line-icon` and `text-warning` |
| AC-1, AC-3: Needs Review lines with both reasons | component | the same, for the icon of each line |
| AC-2: the box is defined once | unit (reads `components.css`, as `theme.spec.ts` does) | the `.line-icon` body is exactly `mt-0.5 size-4 shrink-0`, and no other rule applies those three utilities together |
| AC-2: the old classes are gone | unit (reads `src`) | no non-spec file under `src/` holds `notice-line-icon` or `warning-icon` |
| AC-3: text, status regions, field description | component | existing specs, unchanged and green (below) |

Existing tests for the last row:

- `day-total-warning.spec.tsx`: "keeps the same status element when the text appears and goes
  (AC-1, AC-2)".
- `plan-form/index.spec.tsx`: "swaps the line inside one status region that stays mounted (AC-2)";
  "says every step in the one reorder line, which stays mounted, in %s (AC-2)"; "marks each refused
  row by its index, counts them, focuses the first in row order and keeps the draft (AC-4)" (the
  field's accessible description); "shows the state badge and the retained warning of an inactive
  Goal, without blocking Save, in %s (AC-4)".
- `week-tab-gate/plan-table.spec.tsx`: "shows the unallocated line first, then the inactive line,
  and keeps "Not allocated" in %s (AC-2)".

Notes for these tests:

- The class is the contract here (AGENTS.md §5.2 Tests), so asserting it is allowed; the line is
  still found by its text (ADR-001), then the icon inside that line. A highlighted plan table row
  has another `TriangleAlert` that this story does not touch.
- `line-icon` is a substring of `notice-line-icon`: assert whole class tokens, or the test passes
  before the change.
- No test asserts that raw copies of the box are gone from `src/` (C1) or reads `docs/`.

**The look: no browser check and no deferred manual row.** The class body and each icon's class list
fix the same declarations as before the change, and the tests above fail when the box or a listed
tone changes. ADR-021 asks for browser rows on NFR-005 and NFR-006 of a new or changed page or
dialog; there is none. The choice is SPECIFICATION's (story Notes; context R5), and US-06-27-ops
AC-1 takes a row only if this story has one.

## Open points

None.
