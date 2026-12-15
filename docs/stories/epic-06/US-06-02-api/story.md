---
id: US-06-02-api
epic: EPIC-06
layer: api
title: Confirm the first plan of a week
risk: high
depends_on: US-06-01-api
brd_refs: [FR-028, BR-019, BR-020, BR-022, NFR-002, NFR-003]
epic_refs: [WF-AC-04, WF-AC-06, WF-AC-07, WF-AC-08, WF-AC-09, WF-AC-10, WF-AC-11, WF-AC-16, D-06-01]
version: 1
---

# US-06-02-api — Confirm the first plan of a week

**As** a signed-in user **I want** to confirm my Focus Goals and their Planned Attention for a
week **so that** the week has an Original Plan that never changes.

- **AC-1** Given a current or plannable future week with no confirmed plan and 1–5 distinct
  Active Goals of Active Projects, each with an integer Planned Attention from 1 to 100 and a
  total of at most 100, when I confirm, then version 1 is stored with the Goals, their
  allocations, the order I gave and the server time, and it is both the Original and the Current
  Plan. _(WF-AC-04, 06, 07, 11; BR-019, BR-020; epic §4.1)_
- **AC-2** Given 0 or more than 5 Goals, the same Goal twice, a Planned Attention that is
  missing, not an integer, 0, negative or above 100, or a total above 100, then the plan is
  refused naming what is wrong and nothing is stored; the accepted and refused values are written
  as shared validation vectors for the web (ADR-004). _(WF-AC-04, 06, 07, 08; epic §9)_
- **AC-3** Given a total below 100, then the plan is stored and reads as Needs Review with the
  unallocated share 100 − total. _(WF-AC-09, 10; BR-019)_
- **AC-4** Given the week already has a confirmed plan (another tab confirmed first), when I
  confirm again as a first plan, then it is refused as a stale write and the stored plan is
  unchanged; a repeat never stores a second version 1. _(NFR-003; ADR-012 → One name; ADR-016
  §1)_
- **AC-5** Given a Goal of another Workspace or an unknown Goal, then nothing is stored and the
  answer follows ADR-011. _(NFR-002)_

Notes: module `focus` (planned in the module map). Adds the plan tables of `focus` (epic §8
technical recommendations: a plan per Workspace and week, immutable versions, one row per Goal
of a version); the order belongs to the plan, not to a version (BR-020 D41). One transaction:
`weeks` assert-open lock, then the Goals through the `goals` contract, then the write (ADR-014
lock order). A draft is never stored: there is no draft endpoint (WF-AC-16). Refusals for an
ineligible Goal and for a closed or out-of-range week: US-06-04-api. Risk `high`: one transaction
across `weeks`, `goals` (and its `projects` lock) and `focus` (D-06-01).
