---
artifact_type: clarification
story: US-04-04-api
layer: api
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-08T21:30:00Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-04/US-04-04-api/story.md, version: 5 }
---

# US-04-04-api — Clarification

## Questions

### Q1 [scope] — A date before the Workspace's first week — blocking

- **Status:** answered
- **Question:** D-04-17 leaves to this story whether Create accepts a date before registration
  (before the Workspace's first timezone entry). Is there any lower bound on `date` at all?
- **Why it matters:** an extra refusal (code, status, vector) or none; what an e2e test proves.
- **Recommended:** any valid calendar date not after today, no lower bound (CON-AC-13 waives
  history before Goal creation; BR-028's first week governs Reflection; D-04-17 gives such a week
  a timezone).
- **Answer:** "No lower bound (Recommended)"
- **Decision:** any valid `YYYY-MM-DD` not after today is accepted; no lower bound → D-04-21.

### Q2 [validation] — How the Note is normalized — blocking

- **Status:** answered
- **Question:** Does the Note follow the Description rules (PRJ-BR-010, D-02-07, D-02-12): ends
  trimmed, empty/blank after trim stored as `null`, `\p{Cc}` other than tab/LF/CR refused
  (`control_characters`), length counted after trim, no NFC; `null` or absent = no note?
- **Why it matters:** DTO transform, stored value, shape of `contributionVectors.note`
  (`NormalizedVectorSet` with `stored`, ADR-004) mirrored by the web in Zod.
- **Recommended:** yes, Description rules with bound 500.
- **Answer:** "Description rules (Recommended)"
- **Decision:** Note = Description rules, bound 500 (trim, blank → `null`, `control_characters`,
  UTF-16 length after trim); `contributionVectors.note` carries `stored` → D-04-22.

### Q3 [errors] — Future date: status, code and precedence

- **Status:** answered
- **Question:** Which code for a date after today, and in which order do refusals apply?
- **Why it matters:** "today" is per Workspace, so the check is in the use case; it must run
  before `assertOpen`; the week lock precedes `lockForNew`.
- **Recommended:** `422 date_in_future`; order `400` → `422 date_in_future` → `409 week_finalized`
  → `404`/`403` → D-04-20 order.
- **Answer:** "422, future first (Recommended)"
- **Decision:** `422 date_in_future`, checked before the week lock; order `400` → `422 date_in_future` →
  `409 week_finalized` → `404`/`403` → D-04-20 order → D-04-23.

### Q4 [response] — Fields of the `201` body

- **Status:** answered
- **Question:** Which exact fields does the `201` body carry?
- **Why it matters:** the response DTO List, Edit and the web reuse.
- **Recommended:** `{ id, goalId, projectId, date, durationMinutes, note, version }`; no names, no
  timestamps, no `requestId`.
- **Answer:** "id..version (Recommended)"
- **Decision:** `201` body = `{ id, goalId, projectId, date, durationMinutes, note, version }` (C1).

### Q5 [data] — Foreign key from `contributions` to `goals`

- **Status:** answered
- **Question:** Plain `goal_id` FK, or composite `(goal_id, workspace_id)` → `goals(id,
workspace_id)`?
- **Why it matters:** ADR-011 requires the composite FK only within one module; this crosses
  modules (pattern 06 allows it, `ON DELETE RESTRICT`).
- **Recommended:** composite FK.
- **Answer:** "Composite FK (Recommended)"
- **Decision:** composite FK `(goal_id, workspace_id)` → `goals(id, workspace_id)`, `ON DELETE RESTRICT` (C2).

### Q6 [errors] — A duplicate `requestId` before US-04-16-api

- **Status:** answered
- **Question:** Until US-04-16-api, a second create with the same `requestId` becomes
  `500 internal_error`. Accepted?
- **Why it matters:** an e2e test would otherwise pin a temporary answer.
- **Recommended:** accepted and untested here (D-04-12 item 2).
- **Answer:** "Accept, untested (Recommended)"
- **Decision:** a duplicate `requestId` answers `500` until US-04-16-api; not tested here (C3).

## Decisions

- D-04-21 (Q1): a Contribution date has no lower bound; recorded in the epic's decisions.md.
- D-04-22 (Q2): the Note follows the Description rules (bound 500); recorded in the epic's
  decisions.md.
- D-04-23 (Q3): future date → `422 date_in_future`, before the week lock; refusal order recorded
  in the epic's decisions.md.
- C1 (Q4): the `201` body (and the shared Contribution response DTO) is
  `{ id, goalId, projectId, date, durationMinutes, note, version }`; no Goal/Project names, no
  timestamps (stored, not returned), no `requestId`.
- C2 (Q5): `contributions` has a composite FK `(goal_id, workspace_id)` →
  `goals(id, workspace_id)` with `ON DELETE RESTRICT`, plus the `workspace_id` FK to
  `app.workspaces` (ADR-011).
- C3 (Q6): a second create with the same `requestId` answers `500 internal_error` until
  US-04-16-api; no test pins it.

## Assumptions

- None.

## Out of scope

- The repeat of a create with the same `requestId` (`200` + stored Contribution): US-04-16-api.
- The daily total and the >24 h warning: a read (US-04-06-api) and web.
- Edit and Delete of a Contribution (US-04-07-api, US-04-08-api); they reuse the internal
  function this story adds.
- Any lower bound on the date (D-04-21).

## Needs an ADR

- None.

## Spec checklist

- Endpoint `POST /api/v1/contributions`, `SessionGuard`, Workspace from the principal; OpenAPI
  with `ApiError` and every code it can return.
- Request DTO: `goalId` (UUID), `date` (`IsCalendarDate`, no static bound), `durationMinutes`
  (int 1–1440, no conversion), `note` (D-04-22), `requestId` (UUID); whitelist.
- Response DTO (C1), `version` 1, no `requestId`.
- Refusal order and codes (D-04-23, D-04-20, R2–R4); domain error → status mapping in
  `presentation/`.
- The internal lock-check-write function (D-04-12 item 3): signature, weeks ascending
  (`assertOpen`), `lockForNew`, caller's write, one UoW; reused by Edit and Delete.
- Prisma model + migration `app.contributions`: `id uuidv7`, `workspace_id` FK, composite goal FK
  (C2), `date date`, `duration_minutes integer` with a 1–1440 check if chosen, `note text NULL`,
  `version integer NOT NULL DEFAULT 1`, `request_id uuid NOT NULL` + unique
  `(workspace_id, request_id)`, `created_at`/`updated_at`; grants for the `app` role.
- `contributionVectors` (duration, note with `stored`) in `@archipelago/shared/validation-vectors`.
- Tests: unit (use case refusals, order), integration (finalized seeded week, concurrent
  finalization lock, archive race, foreign-Workspace 403), e2e (201, 400 fields, 401).
- Logging: IDs only, never the note or body (ADR-007).


## Story changes

Edits to story.md, applied after the owner's confirmation ("yes", 2026-12-08) → story.md v5:

- AC-1: the answer is `201` with `{ id, goalId, projectId, date, durationMinutes, note,
  version: 1 }` (C1); the note is stored per D-04-22 (trimmed, blank → `null`); add D-04-21
  (any date not after today, no lower bound) to its refs.
- AC-2: add "a note with a control character other than tab/LF/CR (`control_characters`)" to the
  `400` cases; vectors of the note carry `stored` (D-04-22).
- AC-3 changed to: Given a date after today (today in the timezone of the current week) the answer
  is `422 date_in_future`; given a finalized week `409 week_finalized`; given a Goal the
  eligibility contract refuses, the D-04-20 codes (`409 project_archived`, `409 goal_archived`,
  `409 goal_completed`, `422 goal_not_active_on_date`; the pre-creation exception applies); the
  refusals apply in the order of D-04-23 and nothing is stored.
- Notes: composite FK `(goal_id, workspace_id)` → `goals(id, workspace_id)` (C2); a duplicate
  `requestId` answers `500` until US-04-16-api, untested (C3); `epic_refs` add D-04-20…23.
