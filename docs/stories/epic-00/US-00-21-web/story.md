---
id: US-00-21-web
epic: EPIC-00
layer: web
title: Open a select with Enter
risk: normal
depends_on: null
brd_refs: [FR-051, NFR-005, FR-017]
epic_refs: [D-03-01, D-03-37, GOAL-AC-16]
version: 1
---

# US-00-21-web — Open a select with Enter

**As** a keyboard user **I want** Enter on a closed select to open its list **so that** I can
choose an option the way I expect and never send a form by accident.

- **AC-1** Given the closed Project select of Create Goal, when I press Enter, then its list opens
  and the form is not submitted, in Chrome, Firefox and Safari. _(D-03-37; FR-051; NFR-005)_
- **AC-2** Given a closed Status, Project or Priority filter select on the Goals List, when I press
  Enter, then its list opens, the URL and the list do not change, and the focus stays on the
  select. _(D-03-37; NFR-005; FR-017)_
- **AC-3** Given an open list, when I choose an option by keyboard, then the select takes it, the
  list closes and the focus stays on the select; a filter select then changes the URL and the
  list as today. Arrow Up, Arrow Down and Space on a closed select keep working.
  _(NFR-005; GOAL-AC-16)_
- **AC-4** Given any other field of a create or edit form, then the Enter rule of US-00-14-web is
  unchanged, and Ctrl/Cmd+Enter on a focused select submits the form. _(FR-051 D36, D37)_

UI: no new state; `docs/design/mockups/epic-03-goals/06-create-goal.html` (Default) and
`01-goals-list.html` (filters). Corrections: none. Strings: none expected; any new one in `en` +
`uk`.

Notes: shared primitive `components/ui/select.tsx` and the Enter rule of `handleFormEnterKeyDown`
(`lib/utils`), so a foundation story; it applies to every select of every later form and filter
(D-03-37). Supersedes design README → Foundations → Forms "Enter is left alone on … a native
`select`" and pattern 10a "A … `select` … keep[s] Enter"; both are rewritten at this story's
HUMAN_ACCEPTANCE (D-03-37 Promote), not by the story. **Feasibility, for CONTEXT and
CLARIFICATION:** whether a native `select` can be opened by script in all three browsers (e.g.
`showPicker()`) is not established. If it cannot, the alternative is a non-native listbox, which
changes "a choice from a list is a native `select`" (design README) and likely adds a dependency;
both need the owner's approval before PLANNING. A jsdom spec proves the key handling; the real
opening in Chrome, Firefox and Safari is a manual check, re-run by US-03-15-ops (GF-7, GL-4).
