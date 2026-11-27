---
artifact_type: clarification
story: US-02-05-api
layer: api
version: 1
status: APPROVED
interview: done
updated_at: 2026-11-27T19:41:59Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-02/US-02-05-api/story.md, version: 2 }
---

# US-02-05-api — Clarification

## Questions

### Q1 [response] — Endpoints and the status of a first transition

- **Status:** answered
- **Question:** Should Archive and Restore be `POST /api/v1/projects/:id/archive` and
  `POST /api/v1/projects/:id/restore`, answering `200` with the Project both on the first call and
  on a repeat?
- **Why it matters:** Fixes the OpenAPI operations, the generated client US-02-05-web consumes, and
  the status every test asserts (NestJS defaults `POST` to `201`, so `@HttpCode(200)` is needed).
  Epic §8 only proposes the paths; §13.3 leaves endpoints open; ADR-016 §4 sets `200` only for a
  repeat.
- **Recommended:** Those paths, `operationId` `archiveProject` / `restoreProject`, no request body
  DTO (a sent body is ignored), `200` with the D-02-10 Project on first call and repeat — nothing
  is created, and the client treats both alike.
- **Answer:** "Yes, as proposed (Recommended)"
- **Decision:** C1.

### Q2 [data] — Where `archived_at` gets its time

- **Status:** answered
- **Question:** Should the Archive use case take the instant from the `Clock` port, or should the
  SQL write `now()`?
- **Why it matters:** Decides whether `ProjectsModule` and the use cases get `Clock` injected and
  whether tests can assert an exact `archived_at`. ADR-006 allows a DB `now()` for audit
  timestamps; rule decisions use `Clock`. `archived_at` is a state marker no rule reads.
- **Recommended:** Inject `Clock` (`SystemClock` / `FakeClock`): ADR-006 says application code
  takes "now" from `Clock`, identity and registration already do, and the int test can assert the
  stored instant.
- **Answer:** "Clock port (Recommended)"
- **Decision:** C2.

### Q3 [concurrency] — Zero rows, then the re-read finds the starting state

- **Status:** answered
- **Question:** An Archive's conditional write matches zero rows (a concurrent Archive committed
  first), then a concurrent Restore commits before the re-read, which shows Active. What does the
  caller get?
- **Why it matters:** The spec and the use-case unit test need a defined branch; ADR-016 §4 names
  only two outcomes.
- **Recommended:** `200` with the re-read Project as it is now: our Archive is ordered before the
  concurrent Restore and found the target already reached; the user sees the current state and
  decides (NFR-003 D30); no retry (ADR-016 §6), no new code. Unit test with a fake repository; no
  int test required.
- **Answer:** "200, current Project (Recommended)"
- **Decision:** C3.

## Decisions

- C1 (Q1): `POST /api/v1/projects/:id/archive` (`operationId` `archiveProject`) and
  `POST /api/v1/projects/:id/restore` (`restoreProject`); no request body DTO, a sent body is
  ignored; both answer `200` (`@HttpCode(200)`) with the D-02-10 Project on the first transition
  and on a repeat.
- C2 (Q2): The Archive use case takes `archived_at` from the injected `Clock` port (`SystemClock`
  in production, `FakeClock` in tests); `ProjectsModule` provides `Clock` to it. Restore writes
  `archived_at = NULL` and needs no time.
- C3 (Q3): A zero-row conditional write is followed by a re-read in the same transaction; whatever
  state the re-read finds (target state, or the starting state after a concurrent opposite
  transition) the answer is `200` with the re-read Project, no write, no retry, no new error code.
  Applies to Archive and Restore alike; covered by a use-case unit test with a fake repository.

## Assumptions

## Out of scope

- Goal, Contribution, Progress and Weekly Focus effects of Archive/Restore (D-02-02, D-02-03,
  D-02-04).
- A `projects` contract for other modules (D-02-02, context R10).

## Needs an ADR

- None.

## Spec checklist

- Two routes on `ProjectsController`: paths, `operationId`s, `@HttpCode(200)`, `SessionGuard`,
  `ProjectIdParamDto`, OpenAPI responses `200` / `400` / `401` / `403` / `404`; regenerated
  `packages/api-client` and the OpenAPI drift test.
- Two use cases (`ArchiveProject`, `RestoreProject`) in one `UnitOfWork.run`: `CallerWorkspace.of`
  → `findById` → `assertWorkspaceResource` → conditional write → re-read on zero rows (C3).
- Repository port methods and Prisma adapter: `updateMany` filtered on `archivedAt: null` (archive)
  / `archivedAt: { not: null }` (restore), `version: { increment: 1 }`, `archivedAt` from `Clock`
  (C2) / `null`.
- Error mapping: `404 project_not_found`, `403 forbidden` (one `warn` by the helper), `401`; no new
  code (context R1).
- Tests: first transition (state, `version + 1`, only the Project's row changed, stored
  `archived_at` equals the `FakeClock` instant); repeat (`200`, no change, no `version` bump);
  PATCH succeeds after Restore with the new `version` (R7); archived name reserved on create and
  rename via the Archive endpoint (AC-4); another Workspace `403` with row unchanged, unknown ID
  `404`, no session `401`, malformed ID `400`; C3 branch as a unit test.

## Story changes

- AC-1 changed to: Given my Active Project, when I archive it, then the answer is `200` with the
  Project, it becomes Archived, its `version` increases by 1, and nothing but the Project's own
  record changes.
- AC-2 changed to: Given my Archived Project, when I restore it, then the answer is `200` with the
  Project, it becomes Active at once, its `version` increases by 1, nothing else changes, and it
  can be edited again.
- Notes: endpoint line replaced by C1; added "a concurrent opposite transition between the
  zero-row write and the re-read also answers `200` with the re-read Project (C3)" and
  "`archived_at` comes from `Clock` (C2)".
