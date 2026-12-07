---
artifact_type: clarification
story: US-03-11-api
layer: api
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-04T10:25:00Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-03/US-03-11-api/story.md, version: 2 }
---

# US-03-11-api — Clarification

## Questions

### Q1 [data] — How the backfill is done — blocking

- **Status:** answered
- **Question:** One entry per existing Workspace from `users.time_zone`, effective from its
  registration week (AC-2). (a) one-off SQL data migration with
  `date_trunc('week', <instant> AT TIME ZONE u.time_zone)::date`, an accepted one-time exception
  to ADR-017, int test comparing it with the domain function on DST-edge instants; (b) an
  application-side one-off in `weeks` using the domain function (needs a way to read `users`
  without depending on `identity`); (c) SQL storing a conservative early Monday (UTC week minus
  one). Also: which instant is "registration" — `users.created_at` or `workspaces.created_at`?
- **Why it matters:** decides the migration, its test, and whether ADR-017 needs a note.
- **Recommended:** (a) with `users.created_at`.
- **Answer:** "SQL migration (Recommended)"; instant: "users.created_at (Recommended)".
- **Decision:** Backfill is a one-off SQL data migration using
  `date_trunc('week', u.created_at AT TIME ZONE u.time_zone)::date`, a one-time exception to
  ADR-017 (D-03-32); an int test runs the committed SQL and compares it with the domain function
  on DST-edge instants; an unknown timezone name fails the migration loudly.

### Q2 [errors] — No entry for the week that contains "now" — blocking

- **Status:** answered
- **Question:** When a Workspace has no entry, or "now" falls before its first entry, what does
  "today" do? (a) throw an invariant breach → `500`; (b) fall back to the earliest entry;
  (c) fall back to `UTC`.
- **Why it matters:** the domain function's signature, its tests and US-03-12-api's error path.
- **Recommended:** (a): after AC-1 and AC-2 a miss is a defect, not a user state.
- **Answer:** "Invariant breach → 500 (Recommended)".
- **Decision:** No entry for the instant (none, or now before the first entry) throws an
  invariant-breach error; the caller's request ends in `500`. No fallback timezone.

### Q3 [rules] — Which entry owns the instant at a timezone switch (non-blocking)

- **Status:** answered
- **Question:** With two entries, the switch Monday starts at different instants in the old and
  new zones. (a) settle now: the entry whose `effective_from_week` Monday 00:00 in its own
  timezone is the latest instant ≤ now wins, unit-tested both ways; (b) defer to EPIC-09.
- **Why it matters:** the domain function's lookup and its tests.
- **Recommended:** (a): literal reading of BR-018 / D22.
- **Answer:** "Settle now (Recommended)".
- **Decision:** The entry whose `effective_from_week` Monday 00:00 in its own timezone is the
  latest instant ≤ now wins (D-03-33); unit-tested with two entries, switching east and west.

### Q4 [dependencies] — How the resolved timezone reaches `weeks` at registration (non-blocking)

- **Status:** answered
- **Question:** (a) `identity` returns the resolved `timeZone` in `RegisteredAccount` and the
  Google `create` result, and the workflow passes it to `weeks`; (b) the workflow passes the raw
  value and `weeks` resolves it again.
- **Why it matters:** which contracts change, and whether the two stored names can differ.
- **Recommended:** (a): one resolution, the same name in both places.
- **Answer:** "identity returns it (Recommended)".
- **Decision:** `identity` returns the resolved `timeZone` in `RegisteredAccount` and in the
  Google `create` result; the `registration` workflow passes it to `weeks`.

### Q5 [acceptance] — How "`weeks` depends on no domain module" is enforced (non-blocking)

- **Status:** answered
- **Question:** Is the "no domain module" half of AC-4 enforced by the same lint rule as the
  `temporal-polyfill` import?
- **Why it matters:** AC-4's test.
- **Recommended:** yes: one oxlint `overrides` block with `no-restricted-imports`; a deliberately
  bad import is shown to fail once (recorded in `tests.md`).
- **Answer:** "Same lint block (Recommended)".
- **Decision:** One oxlint `overrides` block with `no-restricted-imports` forbids
  `temporal-polyfill` outside `src/modules/weeks/domain/**` and any import of another
  `src/modules/*` from `src/modules/weeks/**`; a deliberately bad import is shown to fail once
  (recorded in `tests.md`).

## Decisions

- D-03-32 (Q1): backfill by a one-off SQL data migration from `users.created_at` in
  `users.time_zone`; one-time exception to ADR-017 — recorded in the epic's decisions.md.
- C1 (Q2): "today" with no entry for the instant throws an invariant breach (`500` at the
  caller); no fallback timezone.
- D-03-33 (Q3): at a timezone switch the entry whose Monday 00:00 in its own timezone is the
  latest instant ≤ now owns the instant — recorded in the epic's decisions.md.
- C2 (Q4): `identity` returns the resolved `timeZone` (email registration and Google create);
  the workflow passes it to `weeks` — one resolution, the same name in both tables.
- C3 (Q5): one oxlint `no-restricted-imports` overrides block enforces both halves of AC-4's
  boundary; proved once with a deliberately bad import.

## Assumptions

- None.

## Out of scope

- Profile timezone change (FR-008) and writing a second history entry — EPIC-09.
- Week rows, finalized state, lock and every other week operation — EPIC-04 (D-03-03).
- Account deletion of history rows — EPIC-09 (FK `RESTRICT`).
- Any HTTP endpoint or OpenAPI change.

## Needs an ADR

- None.

## Spec checklist

- `weeks` module layout (domain / application / infrastructure), its contract port and the one
  operation "today" (`workspaceId`, `tx` → `YYYY-MM-DD` string); no `Temporal` type crosses it.
- Prisma model and migration for the timezone history (R4 shape), FK `RESTRICT`, unique
  `(workspace_id, effective_from_week)`.
- Backfill SQL (D-03-32) in the same or a following migration; the loud failure on an unknown
  name; its int test against the domain function on DST-edge instants.
- Domain function: week start (`toZonedDateTime`, `compatible`), entry lookup (D-03-33),
  invariant breach on no entry (C1); unit cases of R11 plus two-entry east/west.
- `identity` contract change (C2) and the `registration` workflow change for email and Google
  create, in the same Unit of Work; rollback on later failure (R6); Google sign-in/link writes
  nothing.
- `temporal-polyfill` dependency (ADR-017, pinned version) and the oxlint block (C3).
- Module-map and api-patterns updates at HUMAN_ACCEPTANCE (context Drift).

## Story changes

- AC-1 changed to: Given a new registration (email, or Google creating an account), then
  `identity` returns the resolved timezone and the Workspace's timezone history gets its first
  entry in that timezone, effective from the registration week, in the same Unit of Work as the
  account; a Google sign-in or link of an existing account writes no entry.
- AC-2 changed to: Given every Workspace that exists before this story, then a one-off SQL
  migration gives it one entry in its owner's `users.time_zone`, effective from the week of
  `users.created_at` (D-03-32), and an integration test shows the SQL agrees with the domain
  function on DST-edge instants.
- AC-3 extended: with two entries, the entry whose Monday 00:00 in its own timezone is the latest
  instant ≤ now wins (D-03-33), tested switching east and west; with no entry for the instant,
  "today" throws an invariant breach (`500` at the caller).
- AC-4 extended: one lint rule also forbids `modules/weeks/` from importing any other module.
- `epic_refs` gains D-03-32, D-03-33.
