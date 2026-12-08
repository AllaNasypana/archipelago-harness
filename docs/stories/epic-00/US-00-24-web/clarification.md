---
artifact_type: clarification
story: US-00-24-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-08T09:20:00Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-00/US-00-24-web/story.md, version: 2 }
---

# US-00-24-web — Clarification

## Questions

### Q1 [states] — Clear filters in the empty blocks

- **Status:** answered
- **Question:** The Goals List has a second Clear filters, in the empty blocks "No archived goals"
  and "No goals match these filters". It removes itself too. Should it also move the focus to
  Status?
- **Why it matters:** AC-1 says only "Clear filters"; D-03-48 says "After Clear filters" and the
  design README lists both controls. The empty-block control is a server component, so it needs a
  small client part to set the mark: one more component and its tests.
- **Recommended:** Yes, the same landing for both (D-03-48, WCAG 2.4.3).
- **Answer:** "Yes, same landing (Recommended)"
- **Decision:** Both Clear filters controls (bar and empty block) move the focus to Status.

### Q2 [states] — Landing when Clear leads to "No goals yet"

- **Status:** answered
- **Question:** With no Goal in the Workspace, `/goals?view=archived` shows the bar and "No
  archived goals". Clear filters then leads to "No goals yet", which has no filter bar. Where does
  the focus go then?
- **Why it matters:** The Status control does not exist after that Clear; without a defined
  landing the focus is lost again.
- **Recommended:** The page title, through `focusPageTitle()` (pattern 9a: an action that removes
  its trigger).
- **Answer:** "Page title (Recommended)"
- **Decision:** When the destination renders no filter bar, the focus lands on the page title via `focusPageTitle()`.

### Q3 [a11y] — Scroll on Clear and on the landing focus

- **Status:** answered
- **Question:** Should the Clear link stop the page scrolling (`scroll={false}`), and should the
  landing focus avoid scrolling (`preventScroll`)?
- **Why it matters:** AC-2 says "nothing else on the page moves"; the default `Link` scroll can
  jump to the top when the page is out of view.
- **Recommended:** `scroll={false}` on Clear, as the selects do; a plain `.focus()` so the Status
  control comes into view.
- **Answer:** "scroll={false} + .focus() (Recommended)"
- **Decision:** Clear filters links use `scroll={false}`; the landing uses a plain `.focus()`.

### Q4 [scope] — Where the mechanism lives

- **Status:** answered
- **Question:** Should the mechanism stay in `features/goals`, or move now to `src/hooks/` for
  US-04-09-web?
- **Why it matters:** The story note asks for reuse; `apps/web/AGENTS.md` moves shared code to
  `hooks/` only after a second feature needs it.
- **Recommended:** Keep it in `features/goals`, extend the existing mark; US-04-09-web moves it to
  `src/hooks/` (as D-04-07 did for the paged-list hook).
- **Answer:** "Stay in features/goals (Recommended)"
- **Decision:** Extend the existing mark in `features/goals`; US-04-09-web moves it to `src/hooks/`.

## Decisions

- D-04-15 (Q1–Q4): recorded in the epic's decisions.md — every Clear filters (bar and empty
  block) lands on Status; fallback to the page title when no bar renders; `scroll={false}` on
  Clear, plain `.focus()`; code stays in `features/goals`, US-04-09-web moves it to `src/hooks/`.
- C1 (Q1): the empty-block Clear filters (`goal-list-filtered-empty.tsx`, a server component)
  gets a small client part that sets the focus mark; the block itself stays a server component.

## Assumptions

- None.

## Out of scope

- Runbook GL-6 update (US-04-15-ops, D-04-11).
- Promotion of the rule to web pattern 04 and the design README (HUMAN_ACCEPTANCE).
- Moving the mechanism to `src/hooks/` and the Contributions filters (US-04-09-web, D-04-15).
- Any change to the clear destination (`/<locale>/goals`, Active view) or to Back/Forward.

## Needs an ADR

- None.

## Spec checklist

- Both triggers: the bar's Clear filters (`goal-filter-bar.tsx`) and the empty-block one
  (`goal-list-filtered-empty.tsx`); how each sets the mark (client part for the server block).
- Landing: Status select trigger (`[data-filter="status"]`) after the cleared `href` renders;
  fallback `focusPageTitle()` when no bar renders ("No goals yet").
- Mark semantics: taken once, only for the cleared `href`; Back/Forward finds none (AC-3).
- `scroll={false}` on both Clear links; plain `.focus()`.
- Tab order after the landing (Status → Project → Priority → list); no duplicate announcement.
- No new strings, no route change, no visual change; mockup states 02 → 01, 03 empty states.
- Tests (ADR-001, pattern 12): hook and component specs by role/name for both triggers, the
  fallback, and Back; the real browser landing is the keyboard pass (US-04-15-ops).

## Story changes

- AC-1 changed to: Given the Goals List with a filter in the URL, when I activate Clear filters —
  in the filter bar or in the "No archived goals" / "No goals match these filters" block — with
  the keyboard or the pointer, then the filters are removed as today, the page does not jump to
  the top, and the focus moves to the first filter control of the bar (the Status select).
  _(D-03-48, D-04-15, NFR-005, GOAL-AC-18)_
- AC-4 added: Given the Workspace has no Goal and the URL has a filter, when I activate Clear
  filters and the page shows "No goals yet" without a filter bar, then the focus moves to the
  page title. _(D-04-15, NFR-005)_
- `epic_refs` gains D-04-15; Notes: the mechanism stays in `features/goals`; US-04-09-web moves
  it to `src/hooks/` (D-04-15).
- UI line: mockup states also 03 Empty · Archived / Empty · filtered and Empty · no goals.
