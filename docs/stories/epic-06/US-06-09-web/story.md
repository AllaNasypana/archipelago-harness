---
id: US-06-09-web
epic: EPIC-06
layer: web
title: Start a week from last week's plan
risk: normal
depends_on: US-06-09-api
brd_refs: [FR-029, BR-021, BR-022, NFR-005]
epic_refs: [WF-AC-21, WF-AC-22, WF-AC-23, WF-AC-24, WF-AC-25, WF-AC-26]
version: 2
---

# US-06-09-web — Start a week from last week's plan

**As** a signed-in user **I want** a new week to open with last week's plan as a draft **so
that** I adjust my focus instead of starting from nothing.

- **AC-1** Given an unplanned current or future week whose previous week has a confirmed plan,
  then the page opens on the filled form with a banner naming the source week and version, and
  its Goals in that plan's order with their allocations; nothing is saved until Confirm.
  _(WF-AC-21, 22, 23; FR-029; README → EPIC-06 → Carry Forward)_
- **AC-2** Given a carried Goal that is now Completed, archived or of an archived Project, then its
  row stays with a warning that it must be removed or replaced, and Confirm is `aria-disabled`
  while such a row remains. _(WF-AC-24, 25; BR-021)_
- **AC-3** Given Start from Empty Plan, then every carried row is removed and the form behaves as
  Create Weekly Plan (leaving asks only once a Goal is added); given Cancel, then the Empty state
  offers Create Weekly Plan and Carry Forward Last Plan, and opening the week anew starts with the
  carried draft again. An untouched carried draft asks nothing on leaving.
  _(README → Carry Forward; WF-AC-21; FR-050; D-06-32)_
- **AC-4** Given the previous week has no confirmed plan, then the Empty state is shown and no
  older week is carried; given the carry read or the source-week read fails, then the tab shows its
  Load error, not the Empty state. _(WF-AC-26; BR-021; FR-049)_

UI: `docs/design/mockups/epic-06-weekly-focus/01-plan-draft.html` — states Carry Forward Draft
(+ started from empty, after Cancel), Ineligible carried Goals. Corrections: README → EPIC-06 →
Carry Forward. Strings: `en` + `uk`.

Notes: feature `focus`; the plan form of US-06-02-web. An untouched carried draft asks nothing on
leaving (US-06-08-web). The source week range comes from `GET /weeks/of` (clarification C1).
