---
id: US-04-02-api
epic: EPIC-04
layer: api
title: Report today and the week of a date
risk: normal
depends_on: null
brd_refs: [BR-013, BR-018, NFR-002]
epic_refs: [CON-AC-06, CON-AC-07, CON-AC-19, epic §5, epic §6, D-04-04, D-04-08]
version: 2
---

# US-04-02-api — Report today and the week of a date

**As** a signed-in user **I want** the app to know my today and my weeks the way the server does
**so that** default dates, date limits and week labels never depend on my browser's clock.

- **AC-1** Given a signed-in user, when the web asks for today, then the answer is today's local
  date in the timezone of the current week and the current week's first and last day
  (Monday–Sunday). _(BR-013, BR-018, CON-AC-06, epic §5 default range)_
- **AC-2** Given a local date, when the web asks for its week, then the answer is that week's
  first and last day; a date that is not a valid calendar date in 0001-01-01…9999-12-26 is
  `400 validation_failed` (`calendar_date`); a future date is accepted. _(BR-018, CON-AC-19,
  epic §6 cross-week state)_
- **AC-3** Given the Workspace's clock is just before or just after Monday 00:00 in the week's
  timezone, then today and the current week follow that timezone, not UTC. _(BR-018, D-03-33)_
- **AC-4** Given no valid session, then the answer is `401`; the answers carry only the caller's
  Workspace data and are sent with `Cache-Control: no-store`. _(NFR-002, ADR-011)_

Notes: module `weeks`, presentation over the US-03-11-api "today" and the US-04-01-api week of a
date; read-only, no week row is created. Used by the Add and Edit dialogs (default date and the
DatePicker's last day, CON-AC-07), the range line (US-04-06-web), the Goal Details link
(`to=<today>`, D-04-04) and the cross-week status line (US-04-13-web); the web computes neither
(ADR-014 → Web). Whether the finalized state of the week is in the answer is SPECIFICATION's.
Routes: `GET /api/v1/weeks/today` → `{ today, weekStart, weekEnd }`,
`GET /api/v1/weeks/of?date=` → `{ weekStart, weekEnd }`; no `timeZone`. The controller lives in
`weeks/presentation/` and imports `identity` and `workspaces` (CLARIFICATION Q1).
