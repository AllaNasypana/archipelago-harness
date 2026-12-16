---
id: US-06-06-web
epic: EPIC-06
layer: web
title: Reorder the Focus Goals
risk: normal
depends_on: US-06-02-web
brd_refs: [FR-028, BR-020, BR-023, NFR-005, NFR-006]
epic_refs: [WF-AC-33]
version: 2
---

# US-06-06-web — Reorder the Focus Goals

**As** a signed-in user **I want** to put my Focus Goals in the order I choose **so that** the
plan reads in my order and Expected ties follow it.

- **AC-1** Given two or more Goals in the plan form, then each row's handle is a button named
  "Reorder: <goal>" that pointer and touch can drag; with one Goal it is disabled. _(FR-028 D41;
  README → EPIC-06 → Reordering)_
- **AC-2** Given the keyboard, then Space or Enter picks the row up, the arrow keys move it, Space
  or Enter drops it and Esc cancels; the order changes only on drop and Esc restores it; every
  step is announced in a live region and shown in a line under the table. _(NFR-005; README →
  Reordering)_
- **AC-3** Given a new order, when the plan is confirmed, then it is saved as the plan's order and
  ties of Expected follow it. _(BR-020 D41; BR-023; WF-AC-33)_
- **AC-4** Given a width below `sm`, then the plan stays a native table with four columns —
  handle, Goal (Project and Expected under its name), Planned, Remove — with no horizontal page
  scroll at 320 px. _(NFR-006; README → Foundations → Tables)_

UI: `docs/design/mockups/epic-06-weekly-focus/01-plan-draft.html` — states Create Draft (reorder
from the keyboard, five goals). Corrections: README → EPIC-06 → Reordering, Plan form;
Foundations → Mobile. Strings: `en` + `uk`.

Notes: feature `focus`. One drag-and-drop dependency is approved, chosen and pinned at
PLANNING (root AGENTS.md §5). An order-only save of a confirmed plan: US-06-07-web.
