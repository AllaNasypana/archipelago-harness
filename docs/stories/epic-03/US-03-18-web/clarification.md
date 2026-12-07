---
artifact_type: clarification
story: US-03-18-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-07T16:20:00Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-03/US-03-18-web/story.md, version: 2 }
---

# US-03-18-web — Clarification

## Questions

### Q1 [dependencies] — Which listbox implementation `Select` uses

- **Status:** answered
- **Question:** (a) `@radix-ui/react-select` (the primitive shadcn/ui's Select wraps, Radix
  family already approved); (b) a hand-built ARIA combobox + listbox, no dependency; (c) another
  library (React Aria, Headless UI).
- **Why it matters:** a new dependency needs the owner's approval (AGENTS.md §5). The choice must
  satisfy (checked at PLANNING): Enter opens a closed select; `""` stays a real value ("All …",
  unselected Project, D-03-38) — a sentinel mapped at the caller if the library rejects `""`; the
  chosen label is in the server HTML (pattern 10a); works with react-hook-form (`setValue`,
  `setFocus`); a hidden native `select` is never a `nextFormField` stop; the list fits at 320 px.
- **Recommended:** (a), pinned exactly, with a caller-side mapping for `""` if needed.
- **Answer:** "@radix-ui/react-select (Recommended)"
- **Decision:** `Select` is built on `@radix-ui/react-select`, pinned exactly; `""` mapped to a
  sentinel if the package rejects it, form and URL values stay `""` (D-03-46).

### Q2 [design] — Focus look of the closed select

- **Status:** answered
- **Question:** `field-focus` border (as today) or the `focus-ring` of buttons?
- **Why it matters:** D-03-13 expects `field-focus` (no ring) on text fields; 9a lists `Select`
  under "Text field"; runbook GL-4 (2) expects the field border. A button trigger would inherit
  `focus-ring`.
- **Recommended:** `field-focus` border, no ring.
- **Answer:** "field-focus border (Recommended)"
- **Decision:** The focused closed select shows the `field-focus` border and no ring, as today
  (D-03-13, GL-4 unchanged).

### Q3 [a11y] — Typeahead and keys inside the list

- **Status:** answered
- **Question:** (1) A letter on a closed select: nothing, open, or change the value? (2) In the
  open list: typeahead highlights, arrows stop at the ends, Home/End, Tab closes without a change?
- **Why it matters:** AC-2 (URL unchanged until an option is chosen); the 9a menu rules.
- **Recommended:** (1) never changes the value (may open with the match highlighted); (2) as the
  9a menu.
- **Answer:** "As recommended (Recommended)"
- **Decision:** (1) A letter on a closed select never changes its value (it may open the list
  with the match highlighted). (2) In the open list: typeahead moves the highlight, Arrow keys stop
  at the ends, Home/End go to the first/last option, Tab closes the list without a change and the
  focus moves on. Note for PLANNING: Radix Select's closed-trigger typeahead changes the value and
  its open content prevents Tab by default — verify against the installed package and override
  where it differs.

### Q4 [design] — The open list (no mockup) and touch at 320 px

- **Status:** answered
- **Question:** How is the open list drawn and opened by touch?
- **Why it matters:** AC-5; R7 (unbounded lists); "(archived)" and long names.
- **Recommended:** popover under the trigger (above when no room), at least the trigger's width,
  never wider than the viewport, max height with own scroll, long names wrap; chosen option has a
  check icon and `aria-selected`, highlighted one the `--muted` surface; a tap opens the same list
  (no native picker), a tap outside closes without a change; the placeholder is not listed.
- **Answer:** "As recommended (Recommended)"
- **Decision:** As recommended: popover under the trigger (above when no room), min the
  trigger's width, max the viewport width, max height with its own scroll, long names wrap; chosen
  option = check icon + `aria-selected`; highlighted = `--muted` surface (9a); touch opens the
  same list, no native picker; a tap outside closes without a change; the placeholder is not an
  option.

### Q5 [bff] — How the Project select joins the form

- **Status:** answered
- **Question:** (a) `Controller` (value and ref from react-hook-form, trigger focusable by
  `setFocus`); (b) `register()` on a hidden native `select` the listbox drives.
- **Why it matters:** pattern 10a hydration rule; D-03-38 `setValue` / `setFocus`; the Enter and
  Ctrl+Enter helpers recognise fields by element type.
- **Recommended:** (a), with `nextFormField` and `handleFormEnterKeyDown` taught to treat the
  `Select` trigger as a form field; the 10a Promote records it.
- **Answer:** "Controller (Recommended)"
- **Decision:** The Project select joins the form through a react-hook-form `Controller` (value
  and ref on the trigger, so `setValue('projectId','')` and `setFocus('projectId')` work);
  `nextFormField` and `handleFormEnterKeyDown` treat the `Select` trigger as a form field (Enter
  from Name lands on it, Ctrl/Cmd+Enter on it submits) and never stop on a hidden native `select`.

## Decisions

- D-03-46 (Q1): `Select` uses `@radix-ui/react-select`, pinned exactly — recorded in the epic's
  decisions.md.
- C1 (Q2): focused closed select = `field-focus` border, no ring.
- C2 (Q3): a letter never changes a closed select's value; open list: typeahead highlight, Arrow
  keys stop at the ends, Home/End, Tab closes without a change and moves focus on.
- C3 (Q4): open list layout and touch behaviour as in Q4's Decision.
- C4 (Q5): Project select via `Controller`; the Enter / Ctrl+Enter helpers recognise the trigger.

## Assumptions

- A1: The open list reuses existing tokens (`--muted` highlight, popover surface of
  `DropdownMenu`); no new design token. Challengeable at SPEC_REVIEW.

## Out of scope

- Runbook re-run of GF-7, GL-4, GL-5 and the other changed rows (US-03-19-ops).
- Rewriting the design README and pattern 10a / 04 lines (D-03-40 Promote, at HUMAN_ACCEPTANCE).

## Needs an ADR

- None.

## Spec checklist

- `Select` primitive API (props kept for both callers: `plainEmpty`, placeholder, `data-filter`,
  label association, `aria-invalid` / error) and how `""` maps to a Radix item value.
- Closed look: `fieldSurface`, `h-10`, chevron, muted placeholder, `field-focus` border (C1).
- Open list layout and touch (C3); long lists scroll inside; "(archived)" options; 320 px.
- Keyboard table: closed (Enter / Shift+Enter / Alt+Enter / Space / Arrows open; held Enter once;
  letters never change value; Ctrl/Cmd+Enter submits) and open (Arrows stop at ends, Home/End,
  typeahead, Enter/Space choose, Escape closes keeping focus, Tab closes and moves on) (C2).
- Form wiring via `Controller` (C4): `setValue`, `setFocus`, validation and `409 project_archived`
  states (D-03-38); `nextFormField` / `handleFormEnterKeyDown` changes.
- Filters: URL unchanged until a choice; `router.push` in `startTransition`; focus restored via
  `data-filter`; `GoalFilterFallback` size.
- Server HTML shows the URL / form value before hydration (pattern 10a).
- Removal of `openSelectOnEnter` and the specs it changes (US-00-21-web), never weakened.
- Manual checks: Chrome, Firefox, Safari keyboard and touch at 320 px (re-run by US-03-19-ops).
- No new strings expected; any new one in `en` + `uk`.

## Story changes

Edits to story.md, applied after confirmation:

- AC-1: append "; typing a letter on a closed select never changes its value." before the
  references.
- AC-3: append "In the open list typeahead moves the highlight, the Arrow keys stop at the first
  and last option, Home and End go to them, and Tab closes the list without a change and moves
  the focus on." before the references.
- AC-5 changed to: "Given any width from 320 px, then the closed select and its open list fit the
  viewport with no horizontal page scroll: the list opens under the select (above it when there is
  no room), is at least as wide as the select and never wider than the viewport, scrolls inside
  itself, wraps long names and marks the chosen option with a check; a tap opens the same list and
  a tap outside closes it without a change; every option is reachable by keyboard and by touch,
  and the select keeps its label, the field surface and the `field-focus` border with no ring."
- Notes → "For CLARIFICATION" bullet replaced by: "**Settled at CLARIFICATION:**
  `@radix-ui/react-select`, pinned exactly (D-03-46); the Project select joins the form through a
  `Controller`, and the Enter / Ctrl+Enter helpers treat the trigger as a form field."
