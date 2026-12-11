---
id: US-04-20-web
epic: EPIC-04
layer: web
title: Read today through the BFF
risk: normal
depends_on: US-04-02-api
brd_refs: [BR-013, BR-018, NFR-002]
epic_refs: [CON-AC-06, CON-AC-07, D-04-08, D-04-14, D-04-16]
version: 2
---

# US-04-20-web — Read today through the BFF

**As** a signed-in user **I want** every page that needs today to get it from the server **so
that** default dates, date limits and the calendar never depend on my browser's clock.

- **AC-1** Given a signed-in user, when the browser asks the same-origin BFF for today, then the
  answer is the api's today and the current week's first and last day, as US-04-02-api returns
  them; the web computes neither. _(US-04-02-api AC-1, CON-AC-06, D-04-08, D-04-14, ADR-014 → Web)_
- **AC-2** Given a page rendered on the server that needs today, when it reads it, then it calls
  the same server-only `lib/api` adapter the route uses and gets the same answer, with no request
  from the browser; this story delivers the adapter, and the pages that consume it (Create and
  Edit Goal in US-00-25-web, then the Contributions stories) add their own page-side read.
  _(D-04-16, ADR-014 → Web)_
- **AC-3** Given a missing or ended session, then the BFF answers with the `session_*` codes the
  other BFF reads use; a read never ends the session or sets a cookie. _(NFR-002, D-03-41)_
- **AC-4** Given any answer, then the browser never calls NestJS and receives no token, an api
  failure is the BFF error format, and the answer is private to the caller's session (never in a
  shared cache). _(AGENTS.md §3.3, §3.5; ADR-008; NFR-002)_

UI: none (no page, component or string).

Notes: a BFF route handler under `app/api/` and a server-only adapter in `lib/api/` over the
regenerated client; paths and the response shape are SPECIFICATION's. Scope is today and the
current week only (US-04-02-api AC-1); the week of a given date is read by the Contributions
stories that need it (US-04-13-web). Consumers: the shared `DatePicker` in Create and Edit Goal
(US-00-25-web, D-04-16), then the Add and Edit dialogs, the range line and the Goal Details link
(US-04-04, 06, 07, 11-web). No page helper, browser request or TanStack query here: the consuming
stories add them (C1, C2).
