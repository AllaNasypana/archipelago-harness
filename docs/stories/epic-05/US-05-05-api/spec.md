---
artifact_type: specification
story: US-05-05-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-12-12T15:19:36Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-05/US-05-05-api/story.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-05-api/context.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-05-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-04-api/spec.md, version: 3 }
feedback:
  - { at: 2026-12-12T15:19:08Z, from: SPEC_REVIEW, key: changes_required }
---

# US-05-05-api — Keep Contributions and lifecycle apart from Progress Events

## Summary

A test-only story in module `goals`. One HTTP e2e file proves that Contribution operations,
Update Progress, Goal and Project lifecycle and Edit, and a week set finalized never change a
Progress Event or each other's data, and that no endpoint edits or deletes an Event. No endpoint,
DTO, error, authorization or Prisma change; no production code is added only to make a test
fail. The behavior already holds (R1, R10), so the tests are expected to pass on their first run.

## Acceptance criteria

The operations of AC-1–AC-3 and the `GET` of AC-4 are driven over HTTP and answer 2xx; AC-4 sets
the week finalized in SQL and its `PATCH`/`DELETE` probes answer `404`. "Unchanged" is whole-row
equality of every column of `app.goal_progress_events` (before vs after); a bystander Workspace
(Goal, Events, Contributions) is compared once per AC.

- **AC-1** Given a Goal at 50% with Events in an open and a seeded finalized week and Contributions
  in both, when a Contribution of it is created, edited (open week) or deleted (open week), then
  its Goal row (`progress`, `version`, `updated_at`, history) and its Events are unchanged; also
  for a Completed Goal at 100% (edit, delete). When `PATCH …/progress` changes its progress, then
  all its Contributions (open and finalized week, whole rows) are unchanged; only one Event is
  appended. _(CON-AC-31 rest, D-04-10; PRG-AC-34 Contributions part, D-05-04; BR-016, BR-017; §2.1
  rule 9)_
- **AC-2** Given an Active Goal at 100% with Events, when it is completed and then reopened, then
  `progress` stays 100 after each call and its Events are unchanged (no Event created). _(PRG-AC-25;
  GOAL-AC-26; BR-010, FR-019; §2.1 rule 7)_
- **AC-3** Given a Goal with Events in an open and a seeded finalized week, when the Goal is
  archived, restored, completed (at 100%), reopened or edited, or its Project is archived,
  restored or edited, then its Events are unchanged. _(GOAL-AC-36; PRJ-AC-028, PRJ-AC-034,
  PRJ-AC-041; D-02-04, D-03-05; BR-009, BR-011, BR-017)_
- **AC-4** Given Events in a week with an open row, when the test sets that week finalized
  (`finalizeWeek`), then the Events are unchanged and `GET /goals/:id/progress-events` lists them
  with `finalized: true`. The OpenAPI document offers only `get` on every path containing
  `progress-events`; `PATCH` and `DELETE /api/v1/goals/:id/progress-events/:eventId` with a real
  Event ID answer `404 route_not_found` and the Events are unchanged. _(PRG-AC-16, 30, 33 in part;
  D-05-03, D-05-09; BR-029; C1)_

## Out of scope

- PRG-AC-33 through the Finalize action and the Finalize race with a progress update → EPIC-08
  (D-05-03, NFR-003 race part); Weekly Focus plans unchanged (PRG-AC-34 rest) → EPIC-06 (D-05-04).
- The database refusal of `UPDATE`, `DELETE`, `TRUNCATE` of Events: US-05-08-api (D-05-09, D-05-11).
- New `403` tests: ADR-011 tests exist per endpoint; the bystander check is a data check (R8).
- Any production code, migration or contract change; no vector set (no validation rule, ADR-004).
- Creating an Event from a Contribution stays out of the product (EPIC-05 §1) and is covered by
  AC-1 only as "Events unchanged".

## Design — api

No endpoint, DTO, error, authorization, domain-rule, persistence or side-effect change. Only test
files are added or extended; `apps/api/src` stays as it is.

### Tests (pattern 03)

- **e2e** new `test/goals-progress-independence.e2e-spec.ts` (R13: a new file; the story asks for
  one file driving every operation, and `contributions-lifecycle.e2e-spec.ts` stays as it is).
  Modeled on `contributions-lifecycle.e2e-spec.ts` (US-04-17-api): `createE2eApp` with `FakeClock`
  at `2026-03-18T12:00:00.000Z` and `FakePasswordHasher`; `weekCaller(app)` (UTC); `cleanIdentity()`
  after each test (never `TRUNCATE`, D-05-11); `closeIdentityDb()` after all. Open week Monday
  `2026-03-09`; finalized week Monday `2026-03-02` via `insertWeek(…, true)`.
  - Local `SeedOptions` (as the template): `projectArchived?`, `goalArchived?`,
    `goalStatus?: 'active' | 'completed'`, `progress?`, `open?`, `finalized?`. Local
    `seedWorkspace(options)`: `insertProject` (`archived: projectArchived`), `seedGoal`
    (`archived: goalArchived`, `status: goalStatus`, `progress`), always two Events
    (`insertProgressEvent`): open week `2026-03-10T10:00:00.000Z`, finalized week
    `2026-03-03T10:00:00.000Z`; Contributions on `2026-03-10` (`open`) / `2026-03-03` (`finalized`)
    via `insertContribution`; always `insertWeek(…, '2026-03-02', true)`.
  - Event capture, everywhere: `progressEventFullRowsOf(workspaceId)` — whole rows of the whole
    Workspace. Each seeded Workspace has one Goal, so this equals the Goal's rows and also catches
    an Event created for any other Goal of it.
  - Local `bystander()` (its own `seedWorkspace` with `open`, `finalized`) captures
    `{ goal: snapshotOf, events: progressEventFullRowsOf, contributions: contributionFullRowsOf }`.
    Local `expectUnchanged(call, capture, captureBystander)` as in the template (asserts 2xx); used
    for AC-1–AC-3 only.
  - AC-1 (seed `progress: 50`, `open`, `finalized`): `POST /contributions`, `PATCH
    /contributions/:id`, `DELETE /contributions/:id` (open week) each leave
    `{ goal: snapshotOf, events: progressEventFullRowsOf }` equal; Completed Goal at 100%
    (`goalStatus: 'completed'`, `progress: 100`, `open`): edit, then delete. `PATCH
    /goals/:id/progress` (`{ progress, version }`, 2xx) leaves `contributionFullRowsOf` equal; the
    Event rows after it are the rows before it, unchanged and in order, followed by exactly one new
    row (BR-017).
  - AC-2: seed `progress: 100`; `postGoalAction(…, 'complete')`, then `'reopen'`; after each (2xx),
    `snapshotOf(...).row.progress === 100` and `progressEventFullRowsOf` equals the snapshot.
  - AC-3: one test per operation, with its start state: Goal archive (default), Goal restore
    (`goalArchived`), Goal complete (`progress: 100`), Goal reopen (`goalStatus: 'completed'`,
    `progress: 100`), `PATCH /goals/:id` `{ name, priority, version: 1 }`, Project archive
    (default), Project restore (`projectArchived`), `PATCH /projects/:id`
    `{ name, priority, version: 1 }`; capture = `progressEventFullRowsOf`.
  - AC-4 (no `expectUnchanged`): seed (default options), then `insertWeek(…, '2026-03-09', false)`;
    snapshot Events and bystander; `finalizeWeek(workspaceId, '2026-03-09')`; Events equal;
    `GET /goals/:id/progress-events` (via `getWith`, 200) lists each Event with `finalized: true`.
    Probes: `PATCH` and `DELETE` on `/api/v1/goals/:id/progress-events/:eventId` (real `id` from
    `insertProgressEvent`) each assert `404` with `body.code === 'route_not_found'` (ADR-008;
    pattern 07), then Events and bystander equal their snapshot. OpenAPI check:
    `buildOpenApiDocument(app)` (`src/openapi.ts`); the paths whose key includes `progress-events`
    are non-empty and each has exactly the key `get`.
- **Test support** `test/support/goal-fixtures.ts` (additive): `ProgressEventFullRow` and
  `progressEventFullRowsOf(workspaceId)`: `SELECT *` of `app.goal_progress_events` of one Workspace
  ordered `occurred_at, id` (like `contributionFullRowsOf`). `progressEventsOf` is not whole-row
  (it lacks `id`, `goal_id`) and stays unchanged.
- No unit or int test: no logic is added. OpenAPI drift test is unaffected (no contract change).

## Open points

- If a test fails on its first run, the defect is in the module that wrote the row (R10); the
  implementor reports it and adds no workaround.
- Plan decides whether the three Goal-lifecycle groups share one `describe` per AC; titles name
  the AC and the operation.

## Feedback addressed

| Finding | Change |
| --- | --- |
| F1 | One helper name, `progressEventFullRowsOf(workspaceId)`, in every bullet; scope stated: the whole Workspace's rows (one Goal per seeded Workspace). |
| F2 | AC preamble limits 2xx to AC-1–AC-3 and AC-4's `GET`; AC-4 bullet says it does not use `expectUnchanged` and asserts the `404` probes and unchanged rows directly. |
| F3 | `SeedOptions` lists `projectArchived` and `goalArchived` (plus `goalStatus`, `progress`, `open`, `finalized`); AC-3 bullet names each operation's start state, Project restore from `projectArchived`. |
| F4 | Adopted: after `PATCH …/progress` the earlier full Event rows are unchanged, followed by exactly one new row. |
| F5 | `buildOpenApiDocument(app)`. |
