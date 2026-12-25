---
id: US-00-41-api
epic: EPIC-00
layer: api
title: Give a local test account past weeks with data
risk: high
depends_on: null
brd_refs: [BR-013, BR-020, BR-028, NFR-002, NFR-005, NFR-006]
epic_refs: [WR-AC-02, ADR-021, ADR-014, D-08-04]
version: 1
---

# US-00-41-api — Give a local test account past weeks with data

**As** the owner **I want** a local command that moves a test account back in time **so that**
Reflection pages, which need a past week, can be checked in a real browser.

- **AC-1** Given an account made through the application, with a confirmed plan, Contributions and
  progress updates in its current week, when the command moves it back by a number of weeks, then
  its first week of use, plans with their versions, Contributions and Progress Events lie that many
  weeks earlier and keep their place in the week, and the application reads them as a real past
  week. _(BR-028; WR-AC-02; D-08-04)_
- **AC-2** Given the moved account, then its current week is open and usable as before: a new plan,
  Contribution and progress update are accepted. _(BR-013, BR-020)_
- **AC-3** Given any other account in the same database, when the command runs, then nothing of it
  changes. _(NFR-002)_
- **AC-4** Given a database that is not the local development or test one, or `NODE_ENV=production`,
  when the command starts, then it refuses before its first write; no HTTP endpoint offers the move
  and the production build does not carry it. _(D-08-04; AGENTS.md §7)_

Notes:

- Why: a browser check signs up a new user, whose first week is the current one, and Reflection
  never lists a week before the first week of use (BRD D61). A plan cannot be made for a past week
  and a progress update cannot be backdated, so no path of the application gives such data.
- `risk: high`: it writes the tables of several modules outside their use cases, and it must be
  impossible in production. The mechanism (a script of `apps/api` or another) is settled at
  CLARIFICATION; a test-only endpoint or a grant for `apps/web` is not an option (AGENTS.md §3 rules
  4 and 5).
- It never deletes data. The Playwright helpers call the command; no file of `apps/api` is imported
  by `apps/web`. The owner uses the same command in US-08-01-ops.
- Finalized weeks need no helper: they are made with Finalize Week itself.
