---
id: US-06-09-api
epic: EPIC-06
layer: api
title: Read last week's plan to carry it forward
risk: normal
depends_on: US-06-03-api
brd_refs: [FR-029, BR-021, BR-022, NFR-002]
epic_refs: [WF-AC-21, WF-AC-22, WF-AC-23, WF-AC-24, WF-AC-26]
version: 2
---

# US-06-09-api — Read last week's plan to carry it forward

**As** a signed-in user **I want** last week's plan offered for a new week **so that** I start
from my recent focus instead of an empty form.

- **AC-1** Given a week with no confirmed plan whose immediately preceding week has one, then the
  read gives that week's Current version: its week, its version number, and its Goals in that
  plan's order with their allocations. _(WF-AC-21, 22; epic §4.1 carried order)_
- **AC-2** Given the immediately preceding week has no confirmed plan, then nothing is carried,
  even when an older week has one. _(WF-AC-26; BR-021)_
- **AC-3** Given a carried Goal that is now Completed, archived or of an archived Project, then it
  is carried with that state. _(WF-AC-24; BR-022)_
- **AC-4** Given the read, then nothing is stored and no plan is confirmed. _(WF-AC-23; BR-021)_
- **AC-5** Given the asked week already has a confirmed plan, or is past or beyond the current
  week + 4, then the read answers with no plan to carry, not a refusal. _(BR-021, FR-029, BR-020
  D40; D-06-19)_

Notes: module `focus`; its own read `GET /focus/plans/{week}/carry-forward` answering with the plan
DTO of the preceding week (D-06-19).
