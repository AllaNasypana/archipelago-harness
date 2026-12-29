---
id: US-08-12-api
epic: EPIC-08
layer: api
title: Say in the planning state whether Reflection reviews the week
risk: normal
depends_on: null
brd_refs: [FR-032, FR-040, BR-028]
epic_refs: [WR-AC-48, D61, EPIC-08 §11 EPIC-06, D-08-06]
version: 2
---

# US-08-12-api — Say in the planning state whether Reflection reviews the week

**As** a signed-in user **I want** Weekly Focus to know which past weeks can be reviewed **so that**
it never sends me to a week Reflection does not have.

- **AC-1** Given a past week from the first week of use, finalized or not, then the planning state of
  Weekly Focus says that Reflection reviews it (`reviewable: true`). _(BR-028; epic §11)_
- **AC-2** Given the current or a future week, or a past week before the first week of use, then it
  says that Reflection does not (`reviewable: false`) and still answers `200`. _(WR-AC-48; D61)_

Notes:

- Module `focus`: one more fact in `GET /focus/planning-state`, from the first week of use that the
  `weeks` contract already publishes; the OpenAPI client is regenerated. The web cannot tell such a
  week today.
- The Dashboard read already has the same fact (`outside_reflection`).
