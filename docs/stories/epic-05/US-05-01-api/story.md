---
id: US-05-01-api
epic: EPIC-05
layer: api
title: Tell the week of an instant
risk: normal
depends_on: null
brd_refs: [BR-017, BR-018, NFR-002]
epic_refs: [PRG-AC-29, PRG-AC-30, D-05-01, D-05-03, D-05-07]
version: 2
---

# US-05-01-api — Tell the week of an instant

**As** the `goals` module **I want** to ask `weeks` which week an instant belongs to and whether
that week is finalized **so that** a Progress Event is attributed to the week of its server
timestamp and shown in that week's timezone.

- **AC-1** Given an instant of the caller's Workspace, then the `weeks` contract returns its week:
  the local Monday of the instant in the timezone that owns it (D-03-33), and that timezone — the
  timezone fixed for that week (BR-018) except in the gap of AC-3. An instant at Monday 00:00 local
  belongs to that Monday's week; one just before it to the previous week. An instant before the
  Workspace's first timezone entry is an invariant breach (`500`), as `today`. _(PRG-AC-29,
  ADR-014 contract "the week containing an instant", D-05-07)_
- **AC-2** Given several instants (a page of Events), then one call returns the week of each, with
  no query per instant. _(ADR-014; the page of US-05-04-api)_
- **AC-3** Given a timezone change effective from a later week (a second timezone-history entry
  written by the test), then instants before that week keep the earlier timezone and week; the
  change never moves an earlier instant to another week. After a westward change, an instant
  between the new week's Monday 00:00 in the earlier timezone and in the new one belongs to the
  new week with the earlier timezone, the same week as `currentWeek` at that instant. _(§2.3.6,
  PRG-AC-29, D-05-03, D-03-33, D-05-07)_
- **AC-4** Given a week whose `finalized_at` is set by the test, then the finalized read answers
  it as finalized for the week of an instant in it, and an open week (with or without a row) as
  open; the read takes no lock and creates no row. _(PRG-AC-30, §2.3.7, D-05-03)_

Notes: module `weeks` (ADR-014 contract table: "the week containing an instant"). `WeekCalendar`
has `weekOf(date)`, `today`, `currentWeek`, `dayBounds`; `WeekStatus.finalizedOf` answers for
local dates. SPECIFICATION decides whether AC-4 reuses `finalizedOf` with the Mondays of AC-1 or
needs a new read. No REST endpoint: the readers are US-05-02-api (the week to lock for an Event's
timestamp) and US-05-04-api (each Event's week, timezone and Finalized flag). No `Temporal` type
crosses the contract (ADR-017).
