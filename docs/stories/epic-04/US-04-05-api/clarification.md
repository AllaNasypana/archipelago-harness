---
artifact_type: clarification
story: US-04-05-api
layer: api
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-09T19:44:00Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-04/US-04-05-api/story.md, version: 2 }
---

# US-04-05-api — Clarification

## Questions

### Q1 [rules] — A `goalId` outside the selected `projectId` (D-04-06)

- **Status:** answered
- **Question:** A `goalId` whose Goal is in another Project than `projectId`: empty page, `400
validation_failed`, or the Goal filter ignored?
- **Why it matters:** the query semantics, an extra Goal lookup, a test row, and the same answer
  for US-04-06-api and US-04-09-web (both depend on D-04-06).
- **Recommended:** empty page — the filters are a plain AND (CON-AC-35); no lookup, the same
  answer as a foreign or unknown `goalId` (context R4), so it reveals nothing.
- **Answer:** "Empty page (Recommended)"
- **Decision:** `projectId` and `goalId` are a plain AND: a Goal of another Project gives `200`
  with an empty page, no Goal lookup, no error. Recorded as D-04-06 (DECIDED).

### Q2 [validation] — Malformed query values (AC-3, epic §13 question 2)

- **Status:** answered
- **Question:** How does the api answer a malformed query value (`from`/`to` not a calendar date,
  `projectId`/`goalId` not a UUID, `limit` out of range)?
- **Why it matters:** AC-3 leaves the policy to this clarification; it sets the DTO and the e2e
  rows, and what the web must normalize before it calls.
- **Recommended:** strict `400 validation_failed` with `fieldErrors` per field (`calendar_date`,
  `is_uuid`, `is_int`/`min`/`max`), like `ListGoalsQueryDto` (pattern 07); "graceful" (epic §5)
  is the web's job (US-04-09-web).
- **Answer:** "Strict 400 (Recommended)"
- **Decision:** every malformed query value is `400 validation_failed` with `fieldErrors` for its
  field; the api normalizes nothing. Recorded as D-04-25.

### Q3 [errors] — Code and vector set for `from` later than `to` (D-04-02)

- **Status:** answered
- **Question:** For `from` later than `to`: which `fieldErrors` keys and code, and what is the
  vector set?
- **Why it matters:** the web maps the code to "From can't be later than To." under both fields;
  the shared set fixes the boundary cases.
- **Recommended:** `400 validation_failed` with `fieldErrors: { from: ['date_range_order'],
to: ['date_range_order'] }`, checked after both values pass `calendar_date`. Set
  `dateRangeVectors` in `packages/shared/src/validation-vectors/date-range.ts` with pair-shaped
  values `{ from, to }`: accept `from = to`, `to` alone, `from` alone, a range across a year end;
  reject `from` one day after `to`. Format cases stay with `deadlineVectors`.
- **Answer:** "Both fields (Recommended)"
- **Decision:** `400 validation_failed` with `fieldErrors: { from: ['date_range_order'],
to: ['date_range_order'] }`, checked only when both values are valid calendar dates; the shared
  set is `dateRangeVectors` as recommended.

### Q4 [validation] — A `from` or `to` after today

- **Status:** assumed
- **Question:** Is a `from` or `to` after today accepted?
- **Why it matters:** a bound on the api needs today in the DTO, which is per Workspace (D-04-23
  kept "not after today" out of DTOs).
- **Recommended:** accepted; no Contribution can be in the future, so it only widens the range.
- **Decision:** a future `from` or `to` is accepted; the api sets no upper bound (A1).

### Q5 [nfr] — Index for the list

- **Status:** assumed
- **Question:** Add an index `(workspace_id, date DESC, id DESC)` on `app.contributions` in this
  story?
- **Why it matters:** `to` alone reads the whole history (NFR-010 p95 < 300 ms); today the only
  index is `(workspace_id, request_id)`.
- **Recommended:** yes, one migration with the index only (no data change).
- **Decision:** this story adds the index in one index-only migration (A2).

### Q6 [data] — Resolving `projectId` without reading Goal tables

- **Status:** assumed
- **Question:** How is `projectId` resolved without reading Goal tables (epic §11)?
- **Why it matters:** decides a new `goals` contract call versus a new column and migration.
- **Recommended:** a new non-locking `goals` contract read returning the caller's Goal IDs of a
  Project (empty for a foreign or unknown Project), used as `goal_id IN (…)`; no `project_id`
  column.
- **Decision:** a new non-locking `goals` contract read gives the Goal IDs of a Project; no
  `project_id` column on `app.contributions` (A3).

### Q7 [response] — The item shape

- **Status:** assumed
- **Question:** The item shape.
- **Why it matters:** fixes the OpenAPI schema the web stories (US-04-05-web, US-04-14-web) build
  on.
- **Recommended:** `ContributionListItemDto` = `id, date, durationMinutes, note, version,
goal: { id, name, archived }, project: { id, name, archived }, weekFinalized: boolean`, page via
  `pageOf`; Goal data from a new non-locking `goals` contract `summariesOf` (one query per page),
  finalized flags from a new unlocked `weeks` read for the page's distinct Mondays, the current
  week from a new `weeks` operation (ADR-017 Consequences).
- **Decision:** the item and the contract reads are as recommended (A4).

## Decisions

- C1 (Q3): `from` later than `to` is `400 validation_failed` with `date_range_order` under both
  `from` and `to`, checked after the format of both; shared set `dateRangeVectors`
  (`packages/shared/src/validation-vectors/date-range.ts`, pair values `{ from, to }`).
- D-04-06 (Q1): a `goalId` outside `projectId` is an empty page — recorded in the epic's
  decisions.md.
- D-04-25 (Q2): malformed list query values are refused with `400 validation_failed` — recorded
  in the epic's decisions.md.

## Assumptions

- A1 (Q4): a `from` or `to` after today is accepted; no upper bound on the api.
- A2 (Q5): the story adds the index `(workspace_id, date DESC, id DESC)` on `app.contributions`
  in one index-only migration.
- A3 (Q6): `projectId` is resolved through a new non-locking `goals` contract read (the caller's
  Goal IDs of a Project, empty for a foreign or unknown one); no `project_id` column.
- A4 (Q7): item = `id, date, durationMinutes, note, version, goal: { id, name, archived },
project: { id, name, archived }, weekFinalized`; Goal data from a new `goals` contract
  `summariesOf`, finalized flags from a new unlocked `weeks` read, the current week from a new
  `weeks` operation.

## Out of scope

- A total count or totals of the list (US-04-06-api).
- Any change to Create's response or to Contribution mutations.
- Normalizing malformed URL values (US-04-09-web, D-04-25).

## Needs an ADR

- None.

## Spec checklist

- `GET /api/v1/contributions`: `SessionGuard`, Workspace from `CallerWorkspace` (ADR-011); `401`
  without a session, never `403`.
- Query DTO: `from`, `to` (`calendar_date`, no upper bound), `projectId`, `goalId` (`is_uuid`),
  `limit` 1–100 default 25, `cursor` (`invalid_cursor`); unknown or repeated keys refused; every
  malformed value `400 validation_failed` with `fieldErrors` (D-04-25).
- Pair rule: `date_range_order` under both `from` and `to`, after the format checks (C1);
  `dateRangeVectors` written at TEST_FIRST (ADR-004) and used by the api tests.
- Range semantics: neither date → the current week in its fixed timezone (from `weeks`); `from`
  alone, `to` alone open-ended (D-04-04); bounds inclusive.
- Filters are a plain AND; a `goalId` outside `projectId`, and a foreign or unknown `projectId` /
  `goalId`, give an empty page (D-04-06).
- Order `date` desc, `id` desc; keyset cursor `[date, id]`, `limit + 1` read, no `OFFSET`; page
  `{ items, nextCursor }`, no `totalCount`.
- Item DTO (A4) and the OpenAPI schema with the endpoint's error codes; regenerated
  `openapi.json` and client.
- New contract operations: `goals` (Goal IDs of a Project; summaries of Goals for a page),
  `weeks` (the current week's Monday–Sunday; unlocked finalized state of given weeks; a week
  without a row is open); one query per page for each; module map updated.
- Migration: index `(workspace_id, date DESC, id DESC)` only (A2).
- Tests: another Workspace's rows never listed (ADR-011 Tests); finalized flag with a seeded
  `finalized_at` (D-04-10); the vector set on the DTO.

## Story changes

Edits to story.md, applied after confirmation:

- AC-3 changed to: Given `from` later than `to`, then the answer is `400 validation_failed` with
  `date_range_order` under both `from` and `to`; the vectors of the pair rule (`dateRangeVectors`)
  are published for the web (ADR-004). Given a malformed value (`from` / `to` not a calendar date,
  `projectId` / `goalId` not a UUID, `limit` outside 1–100, an undecodable `cursor`), then the
  answer is `400 validation_failed` naming that field; nothing is normalized.
  _(D-04-02, D-04-25, epic §13 Q2)_
- AC-4 changed to: Given a `goalId` whose Goal is not of the selected `projectId`, then the answer
  is `200` with an empty page. _(D-04-06)_
- Notes: add "A `from` or `to` after today is accepted. Adds the index
  `(workspace_id, date DESC, id DESC)`; `projectId` is resolved through a `goals` contract read,
  not a column."
- `epic_refs`: add `D-04-25`.
