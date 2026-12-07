---
id: US-03-18-web
epic: EPIC-03
layer: web
title: Open every select with Enter in all three browsers
risk: normal
depends_on: null
brd_refs: [FR-051, NFR-005, NFR-006, FR-017]
epic_refs: [D-03-37, D-03-40, D-03-46, GOAL-AC-10, GOAL-AC-16, GOAL-AC-42]
version: 2
---

# US-03-18-web — Open every select with Enter in all three browsers

**As** a keyboard user **I want** Enter on a closed select to open its list in Chrome, Firefox
and Safari **so that** I choose an option the same way in every browser and never send a form by
accident.

- **AC-1** Given the closed Project select of Create Goal (opened from the Goals List), when I
  press Enter, Shift+Enter or Alt+Enter, then its list opens and the form is not submitted, in
  Chrome, Firefox and Safari; Space and Arrow Up / Arrow Down open it too; a held Enter opens it
  at most once; typing a letter on a closed select never changes its value. _(D-03-37, D-03-40;
  FR-051; NFR-005)_
- **AC-2** Given a closed Status, Project or Priority filter select on the Goals List, when I press
  Enter, then its list opens in all three browsers and the URL and the Goals shown do not change
  until I choose an option. _(D-03-37, D-03-40; NFR-005; FR-017)_
- **AC-3** Given an open list, when I move with the Arrow keys and choose an option with Enter or
  Space, then the select takes it, the list closes and does not reopen, and the focus is back on
  the select; Escape closes the list without a change and keeps the focus; a filter select then
  changes the URL and the list as today. In the open list typeahead moves the highlight, the
  Arrow keys stop at the first and last option, Home and End go to them, and Tab closes the list
  without a change and moves the focus on. _(NFR-005; GOAL-AC-16)_
- **AC-4** Given the delivered behaviour of each select, then it is kept: Ctrl/Cmd+Enter on a
  focused select submits its form and Enter in every other field follows FR-051 as today; the
  Create Goal Project select shows no Project until one is chosen and keeps its validation and
  `409 project_archived` states (D-03-38); the Project filter's options keep "(archived)" and the
  "All …" option of each filter stays a real choice; the select shows the value of the URL or the form in the
  server HTML, before hydration. _(FR-051 D36, D37; GOAL-AC-10, GOAL-AC-16; D-03-38)_
- **AC-5** Given any width from 320 px, then the closed select and its open list fit the viewport
  with no horizontal page scroll: the list opens under the select (above it when there is no
  room), is at least as wide as the select and never wider than the viewport, scrolls inside
  itself, wraps long names and marks the chosen option with a check; a tap opens the same list
  and a tap outside closes it without a change; every option is reachable by keyboard and by
  touch, and the select keeps its label, the field surface and the `field-focus` border with no
  ring. _(NFR-006; NFR-005; GOAL-AC-42; D-03-13)_

UI: no new state; `docs/design/mockups/epic-03-goals/06-create-goal.html` (Default, From the
Goals List) and `01-goals-list.html` (filters) — the closed select looks as drawn; the open list
has no mockup. Corrections: design README → Foundations → Forms "A choice from a list is a native
`select`" and → EPIC-03 → Filters "three native selects" are superseded by D-03-40 (rewritten at
this story's HUMAN_ACCEPTANCE, not by the story). Strings: none expected; any new one in `en` +
`uk`.

Notes:

- **Scope:** the shared primitive `components/ui/select.tsx` and its two callers,
  `features/goals/components/goal-fields.tsx` (Create Goal Project select) and
  `goal-filter-bar.tsx` (three filters). A shared primitive tracked in EPIC-03, as D-03-40 names
  it ("a new EPIC-03 web story"); every later select uses it.
- **Supersedes** the `showPicker()` mechanism of US-00-21-web (its clarification C1–C4) and the
  Safari limitation of D-03-40; US-00-21-web is `DONE` and is not edited. Its jsdom key-handling
  specs that the new select changes are updated in this story.
- **Settled at CLARIFICATION:** `@radix-ui/react-select`, pinned exactly (D-03-46); the Project
  select joins the form through a `Controller`, and the Enter / Ctrl+Enter helpers treat the
  trigger as a form field.
- **Not here:** the runbook re-run of GF-7, GL-4, GL-5 and the other rows the change alters
  (US-03-19-ops). Pattern 10a's `Select` line and Enter rule and the design README lines are
  promoted at this story's HUMAN_ACCEPTANCE (D-03-40 Promote).
