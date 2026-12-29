---
id: US-00-41-api
epic: EPIC-00
layer: api
title: Give a local test account past weeks with data
risk: high
depends_on: null
brd_refs: [BR-013, BR-020, BR-028, NFR-002, NFR-005, NFR-006]
epic_refs: [WR-AC-02, ADR-021, ADR-014, ADR-017, D-08-04, D-08-08, D-08-09]
version: 2
---

# US-00-41-api — Give a local test account past weeks with data

**As** the owner **I want** a local command that moves a test account back in time **so that**
Reflection pages, which need a past week, can be checked in a real browser.

- **AC-1** Given an account made through the application, with a confirmed plan, Contributions and
  progress updates in its current week, when the command moves it back by a number of weeks, then
  its first week of use, plans with their versions and confirmation times, Contributions, Progress
  Events and the creation, archive and transition times of its Goals and Projects lie that many weeks
  earlier, at the same weekday and local time in the timezone of the account, also across a clock
  change, and the application reads them as a real past week; deadlines, versions, progress values
  and identity data are unchanged. _(BR-028; WR-AC-02; D-08-04; D-08-08)_
- **AC-2** Given the moved account, then its current week is open and usable as before: a new plan,
  Contribution and progress update are accepted. _(BR-013, BR-020)_
- **AC-3** Given any other account in the same database, when the command runs, then nothing of it
  changes. _(NFR-002)_
- **AC-4** Given a connection whose effective host is not loopback, a database other than
  `archipelago` or `archipelago_test`, or `NODE_ENV=production`, when the command starts, then it
  refuses before its first write and names the failed check, never the URL; no HTTP endpoint offers
  the move and the production build does not carry it. _(D-08-04; AGENTS.md §7)_
- **AC-5** Given an unknown email, a number of weeks that is not a whole number from 1 to 52, an
  account with a finalized week, or an account that would keep a plan in the current or a later week
  after the move, when the command runs, then it exits with a non-zero code and nothing changes; a
  successful run is one transaction, and a second run moves the account again. _(BR-029; BR-020)_

Notes:

- Why: a browser check signs up a new user, whose first week is the current one, and Reflection
  never lists a week before the first week of use (BRD D61). A plan cannot be made for a past week
  and a progress update cannot be backdated, so no path of the application gives such data.
- `risk: high`: it writes the tables of several modules outside their use cases, and it must be
  impossible in production. The command lives in `apps/api` outside `src` and is started by a script of its
  `package.json`; a test-only endpoint or a grant for `apps/web` is not an option (AGENTS.md §3 rules
  4 and 5).
- It never deletes data. The Playwright helpers call the command; no file of `apps/api` is imported
  by `apps/web`. The owner uses the same command in US-08-01-ops.
- Finalized weeks need no helper: they are made with Finalize Week itself.
- The output names the new first week and counts, never the email (ADR-007). A test fails for an
  `app` table with `workspace_id` that the command neither moves nor lists as having no week
  (D-08-09).
