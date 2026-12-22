---
artifact_type: implementation_plan
story: US-06-12-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-16T11:40:00Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-06/US-06-12-api/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-12-api/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-12-api/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-12-api/spec-review.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-11-api/spec.md, version: 2 }
---

# US-06-12-api — Plan

## Approach

A test-only story: no `src/` file changes (R1, R9). One fixture, `planFullRowsOf`, is added beside
`planRowsOf`, and one e2e file, modelled on `test/goals-progress-independence.e2e-spec.ts`, drives
every operation over HTTP. The file builds a base (Projects, Goals by fixtures; plan v1 and v2 over
HTTP), takes a snapshot, runs one operation, and compares. The 13 operations of the spec's case
table are one `it.each` run twice (`open`, `finalized`), so the table is written once. Refusals R1…R3
and the AC-5 OpenAPI/probe checks are separate `it`s. Everything is reused from `test/support/`;
no new support module, no helper for a second use that does not exist.

## Changes

| #   | File (create / modify)                                       | What and why                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | AC                |
| --- | ------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------- |
| 1   | modify `apps/api/test/support/weekly-plan-fixtures.ts`       | Add `export interface PlanFullRows { plans: Row[]; versions: Row[]; versionGoals: Row[]; positions: Row[] }` (`Row = Record<string, unknown>`) and `export async function planFullRowsOf(workspaceId: string): Promise<PlanFullRows>`: `SELECT *` of `app.weekly_plans`, `…_versions`, `…_version_goals`, `…_goal_positions` where `workspace_id = $1`, each `ORDER BY id`; same `tableExists('weekly_plans')` guard and empty form as `planRowsOf`; values as the driver returns them (model: `contributionFullRowsOf`). `planRowsOf`, `seedGoals`, `insertPlanVersion` unchanged.                                                                                                       | AC-1…AC-5         |
| 2   | create `apps/api/test/focus-plan-independence.e2e-spec.ts`   | The only new test, structure below. Imports from `support/`: `createE2eApp`, `FakeClock`, `FakePasswordHasher`, `cleanIdentity`/`closeIdentityDb`, `weekCaller`/`getWith`, `insertProject`, `seedGoal`/`postGoalAction`/`snapshotOf`, `finalizeWeek`/`weekRowsOf`, `contributionFullRowsOf`, `planFullRowsOf`; `buildOpenApiDocument` from `../src/openapi.js`; `expectedAttentionOf` is not imported (Expected values are literals of the spec's case table, read through HTTP).                                                                                                                                                                                                       | AC-1…AC-5         |

### Structure of the test file (#2)

- Constants: `PLANS`, `GOALS`, `PROJECTS`, `CONTRIBUTIONS`, `EXPECTED`, `ATTENTION` paths;
  `OPEN_NOW = 2026-03-18T12:00:00.000Z` (Wednesday), `FINAL_NOW = 2026-03-25T12:00:00.000Z`
  (answers spec F6: midday instants), `W = '2026-03-16'`, `W1 = '2026-03-23'`; Contribution dates
  `2026-03-17` (in W) and `2026-03-24` (in W + 1). `beforeEach` sets the clock to `OPEN_NOW`;
  `afterEach` runs `cleanIdentity`; `afterAll` closes the DB and the app (as the precedent).
- `seedBase(mode: 'open' | 'finalized')`: `weekCaller(app)` (UTC); Project A (priority 1) with
  Goal A (priority 2, progress 100) and Project B (priority 2) with Goal B (priority 2, progress
  40) through `insertProject` / `seedGoal` (distinct names and `nameKey`s); at `OPEN_NOW`
  `POST /focus/plans/W` v1 (`version: 0`, A 60, B 40) and `PUT` v2 (`version: 1`, order B, A with
  B 30, A 70). For `finalized`: also `POST` Contribution `C_W` (Goal A, `2026-03-17`, 30 min); then
  the clock to `FINAL_NOW`, sign in again over `/auth/sign-in` with `X-Client-Ip: uniqueClientIp()`
  and the fixture password `pw` (pattern 03: clock set before sign-in; the token replaces the
  caller's), then `finalizeWeek(workspaceId, W)`. Answers `{ user, token, projectA, projectB,
goalA, goalB, contributionW? }`. A bystander is seeded the same way (`open` mode, own Workspace,
  its own confirmed plan) and gives `planFullRowsOf` only.
- `snapshot(base)`: `{ rows: planFullRowsOf(caller), bystander: planFullRowsOf(other), plan:
GET plans/W, history: GET plans/W/versions, expected: GET expected-attention?goalId=A&goalId=B,
contributions: contributionFullRowsOf, attention: GET analytics/weeks/{weekOfRow}/attention }`.
  `weekOfRow` is W (`open`) or W1 (`finalized`); the plan and History are always read at W.
- `stored(body)`: deep copy with the live fields (`name`, `completed`, `archived`, `project`) of
  every Goal entry removed; compared with `toEqual` (spec C3). The live fields are asserted
  separately per row, from the case table's last column.
- Case table: an array of 13 `{ name, setup, run, live, expectedAfter?, trackedDelta? }` objects
  (spec case table; `setup` and `run` take `base` and answer the supertest call or nothing;
  `live` takes the plan body after and expects the new state). `it.each` over `['open',
'finalized']` × the table builds the 26 cases; each case: `seedBase`, seed bystander, `setup`,
  `before = snapshot`, `run` and assert 2xx, `after = snapshot`, then: rows deep-equal; bystander
  rows deep-equal; `stored(plan)` and `stored(history)` equal; `live(after.plan)` holds.
  Priority rows assert `expected` changed to the spec's values and every other row asserts it
  equal (row 10 included). Contribution rows assert `contributions` changed as expected and the
  attention `trackedMinutes` moved by the row's delta; other rows assert attention equal.
- Row 3 and 9 `PATCH` bodies read `name` and `version` from the plan (`GET /projects/:id`,
  `GET /goals/:id`) just before; the test writer reads the two request DTOs for the required
  fields. Row 10 sends `{ progress: 60, version }`, `version` read the same way.
- Refusals R1…R3 (`finalized` base only): `POST` Goal A dated `2026-03-17`, `PATCH` / `DELETE`
  `C_W`; each answers `409` with `code: 'week_finalized'` (ADR-008 shape) and leaves `rows`,
  `contributionFullRowsOf`, bystander rows equal.
- AC-5: (a) `buildOpenApiDocument(app).paths`: every path under `/api/v1/focus/plans` has only
  keys among `get`, `post`, `put`, and every path ending `/versions` exactly `['get']`; at least
  one such path found. (b) `it.each(['patch','delete'])` on `/focus/plans/W/versions/1`: `404`,
  `code: 'route_not_found'`, `rows` and bystander equal.

## Impact

- `planFullRowsOf` is additive; `planRowsOf` and its users are untouched. No existing test changes
  expectation; no setup change either. No `src/`, Prisma, OpenAPI or generated-client change.
- If a case fails on its first run, it reports a defect in the behaviour (spec Out of scope); the
  test is not bent. R1 expects all 26 + 3 + 3 cases to pass on first run (as US-05-05-api).
- Run time: each case seeds a Workspace and a plan over HTTP; 32 cases serial is acceptable (the
  precedent runs 20+ similar cases). Pattern 03: `cleanIdentity` removes the plan rows with the
  Workspace; the bystander is tracked through `weekCaller` so it is cleaned too.
- Spec open point answered: `planFullRowsOf` gets no test of its own; every case exercises it and
  a wrong fixture fails its equality (a fixture that returns `EMPTY` is caught by the
  `versions.length > 0` guard the test asserts once on the first `before` snapshot of each case).

## Patterns

| §   | Topic                      | How the plan follows it (Changes #)                                                                                                                                                                                  |
| --- | -------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 03  | Test levels and files      | e2e file `test/*.e2e-spec.ts` over HTTP; `cleanIdentity` after each case; sign-in after moving the clock; `uniqueClientIp()` on sign-in; the bystander's user is tracked by `weekCaller` (#2). Fixture in `test/support/` (#1). |
| 07  | HTTP errors                | `409 week_finalized` and `404 route_not_found` asserted by `code` in the ADR-008 shape (#2; context Q4 adds pattern 07 to the reading list).                                                                          |
| —   | `src/common/` and modules  | No production file touched; helper search: `planFullRowsOf` repeats no existing helper (`planRowsOf` omits `id`/`created_at`, `contributionFullRowsOf` is Contributions only) (#1).                                  |

## Migration

None.

## Decisions

None: no library, pattern, ADR or convention is introduced. The `FINAL_NOW` instants and the one-file
layout follow the US-05-05-api precedent (context Q2, Q3).

## AC → test matrix

| AC   | Test level | Test file                                                    | Cases (incl. boundaries)                                                                                                                                                                                                                                                                                                                  |
| ---- | ---------- | ------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC-1 | e2e        | apps/api/test/focus-plan-independence.e2e-spec.ts            | rows 1-3 × `open` / `finalized`: Project archive; Project restore (Goal A archived first, BR-011; Goal stays archived, no Goal or version added or removed); Project priority P3 (Expected `[55,45]` → `[44,56]`, rows equal); bystander equal                                                                                           |
| AC-2 | e2e        | apps/api/test/focus-plan-independence.e2e-spec.ts            | rows 4-9 × `open` / `finalized`: Goal archive; restore (Project archived and restored first); complete (at 100%); reopen; name edit; priority P3 edit (Expected `[55,45]` → `[47,53]`); Goal stays in plan and in every History version with stored allocation and live `completed` / `archived`                                       |
| AC-3 | e2e        | apps/api/test/focus-plan-independence.e2e-spec.ts            | row 10 × `open` / `finalized`: Goal B progress 40 → 60; rows, plan, History, Expected equal; Goal B progress changed                                                                                                                                                                                                                      |
| AC-4 | e2e        | apps/api/test/focus-plan-independence.e2e-spec.ts            | rows 11-13 × `open` (dated W) / `finalized` (dated W + 1): add, edit 30 → 45, delete; rows equal, `trackedMinutes` +20 / +15 / -30; R1-R3 against finalized W: `409 week_finalized`, plan rows and Contribution rows equal                                                                                                               |
| AC-5 | e2e        | apps/api/test/focus-plan-independence.e2e-spec.ts            | OpenAPI: no `patch` / `delete` under `/focus/plans`, `…/versions` paths only `get`; `PATCH` and `DELETE` on `/focus/plans/W/versions/1` → `404 route_not_found`, rows equal                                                                                                                                                              |
| all  | e2e        | apps/api/test/focus-plan-independence.e2e-spec.ts            | bystander Workspace `planFullRowsOf` equal in every case (NFR-002); unauthenticated calls are covered by existing tests, not repeated                                                                                                                                                                                                      |

No row is `deferred`; the spec has no manual check.

## Checks

- `pnpm --filter @archipelago/api test:e2e -- focus-plan-independence` (needs `pnpm db:up`), then
  the full `pnpm --filter @archipelago/api test:e2e` (serial, after `test:int`).
- `pnpm turbo run lint typecheck test --filter=@archipelago/api` (lint warnings of the two files
  read); `pnpm exec prettier --write` on the two files; `node scripts/pattern-check.mjs --gate`.
- `git diff --stat` shows only `apps/api/test/**` plus story artifacts (proof of no `src/` change).
