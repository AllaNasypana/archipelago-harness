---
artifact_type: clarification
story: US-04-01-api
layer: api
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-08T10:50:00Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-04/US-04-01-api/story.md, version: 2 }
---

# US-04-01-api — Clarification

## Questions

### Q1 [rules] — The week of a date before the Workspace's first timezone entry

- **Status:** answered
- **Question:** For a local date whose Monday is earlier than the Workspace's first
  `effective_from_week` (the registration week, A2, or the backfilled week of US-03-11-api), no
  entry has `effective_from_week` ≤ W. Which timezone does that week get?
- **Why it matters:** CON-AC-13 lets a Contribution predate its Goal with no lower bound, so such
  dates reach the contract from US-04-04-api on. BR-018 D22 has no answer before the first entry;
  `todayOf` throws in the analogous case. The spec must say whether "the week of a local date"
  answers or throws there, and the unit tests need the vector.
- **Recommended:** The earliest entry's timezone applies to every earlier week, so the contract
  always answers for a Workspace with at least one entry; a Workspace with no entry stays an
  invariant breach (`500`, as `today`). Whether Create accepts dates before registration is not
  decided here.
- **Answer:** "Earliest entry (Recommended)"
- **Decision:** A week before the first entry takes the earliest entry's timezone; no entry at
  all → invariant breach (`500`). Recorded as D-04-17.

### Q2 [data] — Contract input and shape

- **Status:** answered
- **Question:** What does "assert open" take and how are the operations published?
- **Why it matters:** Fixes the signature every Contribution mutation calls (D-04-12 item 3).
- **Recommended:** `assertOpen(workspaceId, weekStarts: string[], tx)` with week IDs (Mondays);
  a non-Monday is a programming error; duplicates removed, sorted ascending, called once per
  mutation before the caller's own rows. `weekOf(workspaceId, date, tx) → { weekStart, timeZone }`.
  Both published from `weeks/contracts/` next to `WeekCalendar`; the spec picks one service or two.
- **Answer:** "Accept (Recommended)"
- **Decision:** C1 — as recommended.

### Q3 [errors] — The error

- **Status:** answered
- **Question:** Name and payload of the "week finalized" error.
- **Recommended:** `WeekFinalizedError` with `code = 'week_finalized'` and the offending
  `weekStart`, raised before the caller writes anything; each caller's spec picks its own 409 code.
- **Answer:** "Accept (Recommended)"
- **Decision:** C2 — as recommended.

### Q4 [concurrency] — Creating the row on first use

- **Status:** answered
- **Question:** How is the row created when two mutations touch a new week at once?
- **Why it matters:** A naive insert fails with a unique violation in one of them.
- **Recommended:** `INSERT … ON CONFLICT (workspace_id, week_start) DO NOTHING`, then
  `SELECT finalized_at … FOR SHARE`, per week in ascending order; covered by an int test with two
  concurrent transactions.
- **Answer:** "Accept (Recommended)"
- **Decision:** C3 — as recommended.

## Decisions

- D-04-17 (Q1): a week before the Workspace's first timezone entry takes the earliest entry's
  timezone; a Workspace with no entry is an invariant breach — recorded in the epic's decisions.md.
- C1 (Q2): `assertOpen(workspaceId, weekStarts: string[], tx)` — Monday week IDs, a non-Monday is
  a programming error, deduplicated and sorted ascending, called once per mutation before the
  caller's own rows; `weekOf(workspaceId, date, tx) → { weekStart, timeZone }`; both published
  from `weeks/contracts/` (one service or two — the spec picks the smaller).
- C2 (Q3): `WeekFinalizedError`, `code = 'week_finalized'`, carries the offending `weekStart`;
  no HTTP mapping in `weeks`; each caller maps it to its own `409`.
- C3 (Q4): per week, ascending: `INSERT … ON CONFLICT (workspace_id, week_start) DO NOTHING`, then
  `SELECT finalized_at … FOR SHARE`; two concurrent first uses of one week both succeed.

## Assumptions

- None.

## Out of scope

- An HTTP endpoint or a read of today / the current week (US-04-02-api).
- The Finalize action and "mark a week finalized" (EPIC-08).
- Whether Create accepts a date before registration (US-04-04-api).
- Writing a second timezone-history entry from the product (EPIC-09); tests write it (D-04-10).
- Any Contribution code; the first consumer is US-04-04-api.

## Needs an ADR

- None.

## Spec checklist

- Contract: `weekOf` and `assertOpen` signatures, inputs (`YYYY-MM-DD` strings, IANA names, no
  `Temporal` across the boundary — ADR-017), where they are exported, and that both take the
  caller's `tx`.
- Domain: week of a local date (Monday on or before), the week's timezone by the greatest
  `effective_from_week` ≤ W, else the earliest entry (D-04-17); no entry → invariant breach.
- `WeekFinalizedError` (C2) and the non-Monday programming error.
- Prisma model and migration of the week table: `id uuidv7`, `workspace_id` FK `RESTRICT`,
  `week_start date` with the Monday CHECK, `finalized_at timestamptz(3)` null, unique
  `(workspace_id, week_start)`; date via raw SQL (pattern 06).
- Lock: insert-or-ignore then `FOR SHARE`, ascending, deduplicated (C3); lock order rule.
- Test cleanup: `cleanIdentity()` deletes the new table before `workspaces`.
- Tests: unit (week of date across DST, east/west of UTC, UTC, non-hour offset, before the first
  entry, a later entry not re-bucketing); int (first-use creation, concurrent first use, finalized
  → error with nothing written, `FOR UPDATE` waits for the mutation's commit, a later mutation
  sees the finalized week, two Workspaces with the same `week_start`).
- Promote at acceptance: api-patterns §4 Week row, lock-order rule in §1, module map `weeks` row.

## Story changes

Edits to story.md, applied after confirmation:

- AC-1 adds: "…; a week before the Workspace's first timezone entry takes the earliest entry's
  timezone (D-04-17)."
- AC-2 adds: "…, also when two mutations use a new week at the same time."
- `brd_refs` adds `NFR-002` (cited by AC-5); `epic_refs` adds `D-04-17`.
