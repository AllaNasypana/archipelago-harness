---
id: US-06-05-web
epic: EPIC-06
layer: web
title: Show Expected Attention while planning
risk: normal
depends_on: US-06-05-api
brd_refs: [FR-031, BR-023, NFR-005]
epic_refs: [WF-AC-33, WF-AC-34, D-06-07]
version: 1
---

# US-06-05-web — Show Expected Attention while planning

**As** a signed-in user **I want** a recommended share beside each Goal in the plan form **so
that** I can compare my allocation with my priorities.

- **AC-1** Given Goals in the plan form, then each row shows its Expected percentage from the api
  for the current selection and order, and it updates when a Goal is added, removed or moved.
  _(WF-AC-33; BR-023; D-06-07)_
- **AC-2** Given Expected, then it never fills or changes a Planned field, empty or filled.
  _(WF-AC-34; BR-023)_
- **AC-3** Given Expected cannot be read, then the form stays usable and the plan can still be
  confirmed. _(BR-023 advisory only)_

UI: `docs/design/mockups/epic-06-weekly-focus/01-plan-draft.html` — states Create Draft
(filling, five goals), Allocation 100%. Corrections: README → EPIC-06 → Plan form, Confirmed view
(no Expected column). Strings: `en` + `uk`.

Notes: feature `focus`. The web never computes Expected (D-06-07). How the column reads while the
recommendation is in flight is settled at SPECIFICATION.
