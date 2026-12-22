---
artifact_type: clarification
story: US-06-10-api
layer: api
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-16T08:14:52Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-06/US-06-10-api/story.md, version: 2 }
---

# US-06-10-api — Clarification

## Questions

### Q1 [response] — Envelope of the history read

- **Status:** answered
- **Question:** ADR-013 `Page` (`items`, `nextCursor`), or a parent-keyed aggregate
  `{ weekStart, timeZone, items }` (api pattern §10)? (story Notes)
- **Why it matters:** DTO, OpenAPI, the BFF of US-06-10-web, and whether `timeZone` is sent once or
  per item.
- **Recommended:** The parent-keyed aggregate: the list is keyed by one week's plan, the design
  README says "not paged", and ADR-020 wants the week's zone sent with the data.
- **Answer:** "Week-keyed object (Recommended)"
- **Decision:** `{ weekStart, timeZone, version, items }`, no `limit`, `cursor` or `nextCursor`
  (D-06-20).

### Q2 [response] — Item shape and path

- **Status:** answered
- **Question:** Does each item carry the whole snapshot, and what is the path?
- **Why it matters:** The History tab needs number, time, Goal count, total, badges and the
  snapshot; a lighter item would need a second, per-version read.
- **Recommended:** `GET /focus/plans/{week}/versions` (`listWeeklyPlanVersions`); whole snapshot in
  each item (at most 5 Goals): `number`, `confirmedAt`, `original`, `current`, `goals`,
  `totalPlannedAttention`, `unallocated`, `needsReview`; top level also has the plan's `version`.
- **Answer:** "Whole snapshot (Recommended)"
- **Decision:** One read, `GET /focus/plans/{week}/versions`, with the whole snapshot in each item;
  no per-version endpoint (D-06-20).

### Q3 [scope] — Priority-change proof

- **Status:** answered
- **Question:** Does this story test only that a later save leaves older snapshots identical and
  that no priority is returned, leaving the priority-change proof to US-06-12-api?
- **Why it matters:** AC-2 names a priority change; D-06-03 puts cross-module proofs in
  US-06-12-api.
- **Recommended:** Yes; a priority-change test here would duplicate US-06-12-api.
- **Answer:** "Later saves only (Recommended)"
- **Decision:** Test that a later save leaves older snapshots identical and that no priority is
  returned; the priority-change proof stays in US-06-12-api.

### Q4 [concurrency] — A save committing during the read

- **Status:** assumed
- **Question:** Are the versions, their Goals, positions and the Current number read in one
  statement?
- **Why it matters:** Separate statements could mix the state before and after a save.
- **Recommended:** Yes, one statement, as `findCurrent` does.
- **Decision:** A1.

### Q5 [data] — Display names in snapshots

- **Status:** assumed
- **Question:** Do snapshots store Goal names (epic §12)?
- **Why it matters:** Storing them needs a migration and a change to the save.
- **Recommended:** No; names are read live (design README, History), no migration.
- **Decision:** A2.

## Decisions

- D-06-20 (Q1, Q2): the history read, its envelope, item and path — recorded in the epic's
  decisions.md.
- C1 (Q2): `version` is the Current number, `0` without a plan; `items` is then empty.
- C2 (Q3): AC-2 is tested here against later saves and the absence of a priority field only.

## Assumptions

- A1 (Q4): The versions, their Goals, positions and the Current number are read in one statement,
  so a concurrent save cannot split the answer.
- A2 (Q5): Snapshots store no display names; names are read live; no migration.

## Out of scope

- A per-version read; paging; stored Goal names; the priority-change proof (US-06-12-api).

## Needs an ADR

- None.

## Spec checklist

- `GET /focus/plans/{week}/versions` (`listWeeklyPlanVersions`): session guard, Workspace from the
  principal, `no-store`; `400` for a week that is not a Monday date; any past, current or future
  Monday is readable.
- Response DTOs and OpenAPI, the Goal row reused from the plan read; `confirmedAt` as ISO UTC.
- Order: versions newest first; Goals in the plan's current order, dropped Goals after them.
- Original / Current flags, including a single version (both) and an order-only save (no change).
- Live names and states, stored allocations, totals derived per version, no priority.
- No plan and another Workspace's plan: `version: 0`, `items: []`; nothing written.
- One-statement read; generated client regenerated.

## Story changes

Edits to story.md, applied after confirmation:

- AC-2, last clause: "a later save or a priority change never alters it" becomes "a later save
  never alters it, and no priority is returned (the priority-change proof is US-06-12-api)".
- AC-3: "then the list is empty" becomes "then the list is empty, with `version` 0".
- Notes: the envelope sentence becomes "Not paged (README → EPIC-06 → History): one week-keyed
  read with whole snapshots (D-06-20)."
