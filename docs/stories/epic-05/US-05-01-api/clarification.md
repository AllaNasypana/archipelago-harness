---
artifact_type: clarification
story: US-05-01-api
layer: api
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-12T11:27:00Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-05/US-05-01-api/story.md, version: 2 }
---

# US-05-01-api — Clarification

## Questions

### Q1 [rules] — The week and timezone of an instant in the gap after a westward timezone change

- **Status:** answered
- **Answer:** "B: week 11-02, Kyiv (Recommended)"
- **Decision:** D-05-07 — the contract returns the local Monday of the instant in the owning
  entry's timezone (D-03-33) and that timezone; equal to `currentWeek` at that instant.
- **Question:** With a history of Kyiv from 2026-10-26 and New York from 2026-11-02, the instant
  `2026-11-02T02:00Z` is owned by Kyiv (D-03-33), so `today` and `currentWeek` say week
  2026-11-02; that week's fixed timezone (ADR-014) is America/New_York, where the instant is
  Sunday 2026-11-01 21:00. Which week and timezone does the contract return in the gap: A — week
  2026-11-02 with New York; B — week 2026-11-02 with Kyiv; C — week 2026-10-26 with Kyiv?
- **Why it matters:** fixes the AC-1/AC-3 test vectors; US-05-02-api locks the returned week and
  must lock the current week for an Event saved now; US-05-04-api shows the Event in the returned
  zone (epic §8, ADR-020). Reachable only after EPIC-09.
- **Recommended:** B — the week must equal `currentWeek` for `clock.now()` (D-03-33, ADR-014
  "today"), and the owning zone is the only one that shows the instant inside that week; outside
  the gap A and B give the same answer.

### Q2 [errors] — An instant before the Workspace's first timezone entry

- **Status:** answered
- **Answer:** "Throw, as `today` (Recommended)"
- **Decision:** C1 — an instant before the Workspace's first timezone entry throws a plain
  `Error` (invariant breach, `500`), as `today` does; no fallback to the earliest entry.
- **Question:** `todayOf` throws (invariant breach, `500`) for an instant before the first entry;
  D-04-17 gives a local date before it the earliest entry's zone. Which holds for an instant?
- **Why it matters:** one unit test and the error path of the readers.
- **Recommended:** throw, as `today` does: a server timestamp cannot precede registration
  (context R8), so such an instant is a data error.

## Decisions

- D-05-07 (Q1): the week of an instant is its local Monday in the owning entry's timezone
  (D-03-33), returned with that timezone; in the gap after a westward change it equals
  `currentWeek` and its timezone is the earlier entry's, not the week's fixed one — recorded in
  the epic's decisions.md.
- C1 (Q2): an instant before the first timezone entry throws a plain `Error` (`500`), as `today`.

## Assumptions

- A1: the repository answers R1–R11 of `context.md` stand; the owner vetoed none.

## Out of scope

- A REST endpoint, OpenAPI or BFF change (context R11); the readers US-05-02-api and US-05-04-api.
- Changing `weekOf(date)`, `today`, `currentWeek` or D-04-17's fallback for a local date.
- Writing a second timezone entry or finalizing a week in product code (EPIC-09, EPIC-08; D-05-03).

## Needs an ADR

- None.

## Spec checklist

- The contract operation on `weeks/contracts`: name, signature (`workspaceId`, `Date[]`, the
  caller's `TransactionContext`), result per instant (`weekStart` `YYYY-MM-DD`, IANA `timeZone`),
  no `Temporal` type (ADR-017, ADR-006).
- The domain rule: owning entry per D-03-33, week = local Monday in that zone (D-05-07); one
  `history.listOf` per call, no query per instant (AC-2).
- Errors: an instant before the first entry and a Workspace with no entry throw a plain `Error`
  (C1, D-04-17).
- The finalized read for AC-4: reuse `WeekStatus.finalizedOf` with the returned Mondays or a new
  read (story Notes); no lock, no row created.
- Unit vectors: ADR-017 Tests list (Kyiv spring and autumn, west and east of UTC around Monday
  00:00, `UTC`, a non-hour offset), Monday 00:00 boundary, two entries east and west with the gap
  instant of D-05-07 and the overlap, an instant before the first entry.
- Integration: a second `workspace_time_zones` row and a finalized week written by the test
  (D-05-03); the number of queries per call; no `weeks` row created.

## Story changes

Edits to story.md, applied after confirmation:

- AC-1 changed to: Given an instant of the caller's Workspace, then the `weeks` contract returns
  its week: the local Monday of the instant in the timezone that owns it (D-03-33), and that
  timezone — the timezone fixed for that week (BR-018) except in the gap of AC-3. An instant at
  Monday 00:00 local belongs to that Monday's week; one just before it to the previous week. An
  instant before the Workspace's first timezone entry is an invariant breach (`500`), as `today`.
  _(PRG-AC-29, ADR-014 contract "the week containing an instant", D-05-07)_
- AC-3 changed to: Given a timezone change effective from a later week (a second timezone-history
  entry written by the test), then instants before that week keep the earlier timezone and week;
  the change never moves an earlier instant to another week. After a westward change, an instant
  between the new week's Monday 00:00 in the earlier timezone and in the new one belongs to the
  new week with the earlier timezone, the same week as `currentWeek` at that instant. _(§2.3.6,
  PRG-AC-29, D-05-03, D-03-33, D-05-07)_
- `epic_refs` gains D-05-07.
