---
artifact_type: implementation_plan
story: US-05-05-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-12T15:30:00Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-05/US-05-05-api/story.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-05-api/context.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-05-api/spec.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-05-api/spec-review.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-04-api/spec.md, version: 3 }
---

# US-05-05-api — Plan

## Approach

Test-only. One new e2e file, `goals-progress-independence.e2e-spec.ts`, modeled on
`contributions-lifecycle.e2e-spec.ts`: same seeding, bystander and `expectUnchanged` shape, with
Progress Events as the captured data. One additive helper in `test/support/goal-fixtures.ts`
gives whole-row Event capture. No `apps/api/src` change (spec Summary). The behavior already
holds (R1, R10), so the tests are expected to pass on the first run; TEST_FIRST records that and
adds no production code to force a failure. A failing test names a defect in the module that
wrote the row; the implementor reports it and adds no workaround (spec Open points).

## Changes

| # | File (create / modify) | What and why | AC |
| --- | --- | --- | --- |
| 1 | `apps/api/test/support/goal-fixtures.ts` (modify, additive) | Add `interface ProgressEventFullRow` (all seven columns of `app.goal_progress_events`: `id`, `workspace_id`, `goal_id`, `previous_progress`, `new_progress`, `note`, `occurred_at`; `schema.prisma` has no others) and `progressEventFullRowsOf(workspaceId: string): Promise<ProgressEventFullRow[]>`: `SELECT *` (or explicit full column list, as `contributionFullRowsOf` does) of one Workspace ordered `occurred_at, id`. `progressEventsOf` stays as is. | 1-4 |
| 2 | `apps/api/test/goals-progress-independence.e2e-spec.ts` (create) | The e2e file; layout in the next list. Reuses `createE2eApp`, `FakeClock`, `FakePasswordHasher`, `weekCaller`, `getWith`, `insertWeek`, `finalizeWeek`, `insertProject`, `seedGoal`, `snapshotOf`, `postGoalAction`, `insertContribution`, `contributionFullRowsOf`, `insertProgressEvent`, `cleanIdentity`, `closeIdentityDb`, `buildOpenApiDocument`. | 1-4 |

Layout of #2 (the implementor writes the bodies):

- Header, constants, lifecycle hooks as the template: `START = 2026-03-18T12:00:00.000Z`,
  `OPEN_DATE 2026-03-10`, `FINALIZED_DATE 2026-03-03`, `FINALIZED_MONDAY 2026-03-02`,
  `OPEN_MONDAY 2026-03-09`; `beforeEach` resets the clock; `afterEach` `cleanIdentity()`;
  `afterAll` `cleanIdentity()`, `closeIdentityDb()`, `app.close()`. No `TRUNCATE` (D-05-11).
- `SeedOptions` and `seedWorkspace(options)` per spec "Tests": always two Events (open
  `2026-03-10T10:00:00.000Z`, finalized `2026-03-03T10:00:00.000Z`; previous/new consistent with
  the Goal's `progress`), `open`/`finalized` Contributions, always `insertWeek(…, FINALIZED_MONDAY, true)`.
  The seeded Events' `workspaceId` is the user's.
- `bystander()` returns a capture of `{ goal, events, contributions }` for a second seeded
  Workspace (`progress: 40`, `open`, `finalized`). `expectUnchanged(call, capture, captureBystander)`
  as the template (2xx, then both `toEqual`).
- Request helpers (private consts, as the template): `postContribution`, `patchContribution`,
  `deleteContribution`, `patchGoal`, `patchProject`, `postProjectAction`, `patchProgress`
  (`PATCH /goals/:id/progress`, `{ progress, version }`).
- `describe` blocks, titles naming the AC and the operation:
  - `AC-1`: Contribution create / edit / delete (seed `progress: 50`, `open`, `finalized`),
    capture `{ goal: snapshotOf, events: progressEventFullRowsOf }`; Completed Goal at 100%
    (edit, delete); `PATCH …/progress` leaves `contributionFullRowsOf` equal and the Event rows
    are the earlier rows in order plus exactly one new row.
  - `AC-2`: seed `progress: 100`; complete then reopen; after each `progress === 100` and Events
    equal their snapshot.
  - `AC-3`: one `it` per operation (8), capture `progressEventFullRowsOf`, one `describe`.
  - `AC-4`: one `it` for the finalize-by-test + `GET` (`finalized: true` on each Event), one `it`
    per probe (`PATCH`, `DELETE` → `404`, `body.code === 'route_not_found'`, Events and
    bystander unchanged), one OpenAPI `it`.
- Note on the new Event after `PATCH …/progress`: it lands at the clock (`2026-03-18`), after both
  seeded Events, so `occurred_at, id` order keeps the earlier rows first (spec-review Checked).

## Impact

- No `apps/api/src`, OpenAPI, Prisma, migration or generated-client change. The OpenAPI drift test
  is unaffected.
- Existing tests: none changes an expectation. `contributions-lifecycle.e2e-spec.ts` stays as it
  is (R13). `progressEventsOf` and its users stay as they are.
- The file adds a new e2e file that runs serially with the others (`fileParallelism: false`); all
  its rows are removed by `cleanIdentity()` (Events through `deleteProgressEventsOf`).
- Small local duplication of `SeedOptions`/`seedWorkspace`/`expectUnchanged` against the template.
  Accepted: the spec fixes the Event seeding as local, and a shared extraction needs a second
  real use that changes the existing file (outside this story, AGENTS.md §5).

## Patterns

| § | Topic | How the plan follows it (Changes #) |
| --- | --- | --- |
| 03 | Tests | e2e in `test/*.e2e-spec.ts` against `archipelago_test`; `cleanIdentity()` only, never `TRUNCATE` or a trigger bypass; Event cleanup stays in `deleteProgressEventsOf`: #2. Fixture lives in `test/support/`: #1. |
| 07 | HTTP errors | `404` probes assert `body.code === 'route_not_found'` (ADR-008) not just status: #2. |
| api-patterns §4 | Conventions | ADR-011 (bystander is a data check, no new `403` test), ADR-004 (no validation rule, no vector set): #2. |

## Migration

None.

## Decisions

None. No library, no ADR needed. The OpenAPI check uses the existing `buildOpenApiDocument(app)`
(`src/openapi.ts`). One file for the three Goal-lifecycle groups, one `describe` per AC (spec
Open points).

## AC → test matrix

| AC | Test level | Test file | Cases (incl. boundaries) |
| --- | --- | --- | --- |
| AC-1 | e2e | `apps/api/test/goals-progress-independence.e2e-spec.ts` | create Contribution: Goal row, history and Events equal; edit (open week): same; delete (open week): same; Completed Goal at 100%: edit, delete: same; `PATCH …/progress` (50 → other): all Contributions (open + finalized) whole rows equal, Events = earlier rows + exactly one new; bystander unchanged in each |
| AC-2 | e2e | same | Active at 100%: complete → `progress` 100 and Events equal; reopen → `progress` 100 and Events equal (no Event created); bystander unchanged |
| AC-3 | e2e | same | Goal archive, restore (`goalArchived`), complete (100%), reopen (completed, 100%), edit; Project archive, restore (`projectArchived`), edit: Events (open + finalized week) whole rows equal, each 2xx; bystander unchanged |
| AC-4 | e2e | same | `finalizeWeek` on a week with an open row: Events equal, `GET …/progress-events` 200 lists each with `finalized: true`; `PATCH` and `DELETE …/progress-events/:eventId` → `404 route_not_found`, Events and bystander equal; OpenAPI: paths containing `progress-events` non-empty, each with only `get` |

## Checks

Beyond the baseline (`pnpm turbo run lint typecheck test --filter=@archipelago/api`):

- `pnpm db:up`, then `pnpm --filter @archipelago/api test:e2e` (run alone, not alongside `test:int`).
  Expected: the new file passes on its first run.
- `git diff --stat` shows only `apps/api/test/**` files and the story artifacts (no `apps/api/src`).
- `node scripts/pattern-check.mjs --width` clean for the two test files.
