---
artifact_type: test_report
story: US-03-04-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-03T15:35:02Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-03/US-03-04-api/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-04-api/spec.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-04-api/plan.md, version: 1 }
---

# US-03-04-api — Tests

Paths are under `apps/api/`. Every row of the plan's AC → test matrix has a test; no manual check.

## Tests

| AC | Test file | Test names (summary) | Level |
| --- | --- | --- | --- |
| 1, 2, 6 | `src/modules/goals/presentation/list-goals.query.dto.spec.ts` | empty query; `view`/`status`/`priority` accept and reject (`is_in`, repeated key); `projectId` `is_uuid` (uppercase kept); `limit` 1/100/007, 0, 101, `1.5`/`1e2`/`0x10`/empty; `cursor`; unknown keys | unit |
| 3, 6 | `src/modules/goals/application/goal-cursor.spec.ts` | round trip P1–P3, Unicode names; rejects arity, priority 0/4/1.5/"1", name type, control chars, non-UUID id, bad base64url | unit |
| 3, 4, 5 | `src/modules/goals/application/list-goals.spec.ts` | Workspace + filters + `take = limit + 1`; nulls; one UoW order; ONE `summariesOf` over unique IDs and caller (extra row's Project not read); merge; `nextCursor` rules; empty page → no call; rejection rethrown | unit |
| 4 | `src/modules/projects/application/project-references.spec.ts` (extended) | `summariesOf`: `[]` → empty map, no read; one `findSummaries` call with IDs, `workspaceId`, `tx`; keyed map; missing ID → plain `Error` | unit |
| 1, 2 | `src/modules/goals/infrastructure/prisma-goal-repository.list.int-spec.ts` | each view; active Goal of archived Project in `active`; `status`/`projectId`/`priority` alone and ANDed under each view; column mapping | int |
| 3 | same file | P1→P3 then `uk-x-icu` name (ADR-018 set); name beats Project; keyset at take 1/2/5 with no gap or repeat; byte-identical names across Projects ordered by id at a page boundary (F3); `take` cap | int |
| 5 | same file | other Workspace never listed (every view, with cursor); foreign and unknown `projectId` → empty | int |
| 4 | `src/modules/projects/infrastructure/prisma-project-repository.find-summaries.int-spec.ts` | several Projects (one archived) in one call; foreign and unknown IDs excluded; `[]` → `[]`; repeated ID once | int |
| 4, 5 | `src/modules/goals/application/list-goals.int-spec.ts` | real UoW: `project` name/archived per item; `nextCursor` followed to `null`; other Workspace → empty page; no membership → `MembershipMissingError` | int |
| 1, 4, 5 | `test/goals-list.e2e-spec.ts` | default `200` shape, no `nameKey`; each view; Goal of archived Project; per-item Project; ANDed filters; other user / foreign / unknown `projectId` → `200` empty | e2e |
| 3 | same file | order Priority → name; `limit=1` walk to `null`; exact-limit page | e2e |
| 6 | same file | 19 invalid values → `400 validation_failed` with the single `fieldErrors` key and codes; unknown keys `whitelist_validation` | e2e |
| 7 | same file | no / garbage token → `401 session_invalid`; past absolute limit → `401 session_expired` | e2e |
| 4, 6 | same file (OpenAPI) | `listGoals`, tag, bearer, `200 GoalPageResponseDto`, `400`/`401 ApiError`, required nullable `nextCursor`, items ref, query names and enums, `limit` bounds | e2e |

Not tested directly (as in the plan): "no query runs on a 400" (pipe rejects before the controller) and "no SQL join to `app.projects`" (REVIEW reads the diff). `test/openapi.e2e-spec.ts` is unchanged; its drift check fails until IMPLEMENTATION regenerates the client (row 18).

## Stubs

Created so tests compile; IMPLEMENTATION fills them (all throw `not implemented`, except the constants and fakes noted):

| File | Stub |
| --- | --- |
| `src/modules/goals/domain/goal-filters.ts` | final constants `GOAL_VIEWS`, `GOAL_STATUSES` and types (plan row 1) |
| `src/modules/goals/application/goal-cursor.ts` | `GoalCursor`, `formatGoalCursor`, `parseGoalCursor` |
| `src/modules/goals/application/list-goals.ts` | `ListGoals.execute` |
| `src/modules/goals/presentation/list-goals.query.dto.ts` | `ListGoalsQueryDto` whose constructor throws |
| `src/modules/goals/application/goal-repository.ts` | abstract `list`; `GoalView.status: GoalStatus` (row 2, final) |
| `src/modules/goals/infrastructure/prisma-goal-repository.ts` | `list` stub |
| `src/modules/projects/application/project-repository.ts` | abstract `findSummaries` (row 5, final) |
| `src/modules/projects/infrastructure/prisma-project-repository.ts` | `findSummaries` stub |
| `src/modules/projects/application/project-references.ts` | `summariesOf` stub |
| `test/support/goals-test-module.ts` | `listGoals: ListGoals` (plan row 17, final) |
| `FakeProjectRepository.findSummaries` / `FakeGoalRepository.list` | one-line `Promise.reject(new Error('unused'))` in `{archive,restore,update,get,create}-project.spec.ts`, `list-projects.spec.ts`, `{get,create}-goal.spec.ts` (Impact) |

## Red run

- `pnpm test` (apps/api): exit 1; 94 failed, 1686 passed (87 files pass, 4 fail). Every failure is `not implemented` (stub) or its direct consequence: `goal-cursor.spec` 24, `list-goals.spec` 11, `list-goals.query.dto.spec` 55, `project-references.spec` 4. Existing tests stay green.
- `pnpm test:int list-goals.int-spec find-summaries goal-repository.list`: exit 1; 51 failed in 3 files, all `not implemented` (repository stubs, `ListGoals`).
- `pnpm test:e2e goals-list`: exit 1; 41 failed, 0 passed: `404 route_not_found` instead of `200`/`400`/`401`, no `listGoals` operation in the OpenAPI document.
- `pnpm test:e2e openapi`: 26 passed (the drift test stays green until IMPLEMENTATION adds the route; then it fails until regeneration).
- `pnpm typecheck` and `pnpm lint` (apps/api): clean. Prettier applied to the changed files.

## Green on entry

None (first entry).

## Test file hashes

| Test file | SHA-256 |
| --- | --- |
| `src/modules/goals/application/goal-cursor.spec.ts` | 4ab543bffb3204b3384819cc2217ce7d9ac63285cbaaf095b71b35f8335b4b30 |
| `src/modules/goals/application/list-goals.spec.ts` | 1e5f312d52bf1bc4ce69ecbeeff0a5cb5ec27044f5aa284900958636f5ec961a |
| `src/modules/goals/presentation/list-goals.query.dto.spec.ts` | 6658978b53c2fd21e8bcb884bb2c3c8d03d427dca70670aa329ba9a45df8645a |
| `src/modules/projects/application/project-references.spec.ts` | 2b4fc6c841665861f57f26ee1e3de7a790fee4b56130cb030a8768a0e4e0511b |
| `src/modules/goals/infrastructure/prisma-goal-repository.list.int-spec.ts` | 334ad52a1e5e9669f29f0758f0956505508d9e7423c6eee3d186f19bf199678b |
| `src/modules/projects/infrastructure/prisma-project-repository.find-summaries.int-spec.ts` | 2d9784a608cb952c07b12756f73b7d74deb8251eeda13fe8a5bfb72f1049d1cf |
| `src/modules/goals/application/list-goals.int-spec.ts` | 1db1181d5f486ea56055d1511bdc4b2e12b54a600989e860261bbedfdd56ce6d |
| `test/goals-list.e2e-spec.ts` | 6427104e705a7e73dbde878c2e9eafc41554b3fbeaa34bd43c4b194af6fa9cab |
| `test/support/goals-test-module.ts` | a55a59dc631a559456ae55e62bb4add9850b4b994e754f6212b6b394b0267c79 |
| `src/modules/goals/application/get-goal.spec.ts` (stub line only) | 3d33fb5d261ce1fcc2ba13c8f5f42fab5e0af419cf3a28698f6112aaefc83248 |
| `src/modules/goals/application/create-goal.spec.ts` (stub line only) | b365d79bfab2f53d1dbe9ff4c5ac6fcd9a6297596cd8bbfe4addc439841e79fc |
| `src/modules/projects/application/archive-project.spec.ts` (stub only) | 76a3c04384f842d1a4f9dbf6cd5c359992d61371c6e3633737609f7bed6a9170 |
| `src/modules/projects/application/restore-project.spec.ts` (stub only) | 4b9295bfb4fb6f1ac36c1c4aa56c6f4a5f1f6c71b623e5f4e7164ad9e05e775e |
| `src/modules/projects/application/update-project.spec.ts` (stub only) | 96a0ae6569f6fd466b9e2c31b8dbd568c61131df71268d4fe01818cc7fb7152d |
| `src/modules/projects/application/get-project.spec.ts` (stub only) | a32a7bd25c4c4e3b4ae7d029dca942e7f7b13fad99d71675d3133eb531819e7e |
| `src/modules/projects/application/create-project.spec.ts` (stub only) | 41666f9b0140f92461d7c7b1eeb643171f8df38869ef24fb4009b5d98b3697d4 |
| `src/modules/projects/application/list-projects.spec.ts` (stub only) | 20a55ba1262613fa138e22c8f39e7aaa9176b897b8ae09ceea25e5833d0e310d |
