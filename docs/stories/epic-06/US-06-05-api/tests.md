---
artifact_type: test_report
story: US-06-05-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-12-15T19:53:49Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-06/US-06-05-api/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-05-api/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-05-api/plan.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-03-api/spec.md, version: 2 }
feedback:
  - { at: 2026-12-15T19:53:15Z, from: IMPLEMENTATION, key: test_gap }
---

# US-06-05-api — Tests

Paths under `apps/api/`. A row with `update` is an existing file extended; its old cases pass.

## Tests

| AC | Test file | Test name (summary) | Level |
| --- | --- | --- | --- |
| AC-1, AC-2 | `src/modules/focus/domain/expected-attention.spec.ts` | BR-023 example `50, 23, 27`; reversed `27, 23, 50`; one Goal of each of 9 kinds `100`; three equal `34, 33, 33`; `43, 43, 14`; five equal `20`; `[]`; sweep of every list of 1..5 Goals over 9 kinds: sum 100, integer, >= 1, floor/ceil of the exact share; equal Goals differ by 0 or 1, earlier first | unit |
| AC-1, AC-5 | `src/modules/focus/application/get-expected-attention.spec.ts` | items in request order (also `[C,B,A]`); one Goal `100`; call order `caller`, `refOf` per ID, `prioritiesOf` in one transaction with the planned args; unknown / foreign Goal stops the read (no `prioritiesOf`, later ID not read); first refused Goal in request order decides | unit |
| AC-4 | `src/modules/focus/presentation/expected-attention.query.dto.spec.ts` | lone string -> one-item array; lone upper-case -> lower-case; 2 and 5 distinct keep order; array lower-cased; repeat in another case `array_unique`; no key `is_array`; `[]` `array_min_size`; 6 `array_max_size`; bad / mixed / non-string item `is_uuid`; object `is_array`; `fieldErrors` keys `['goalId']`; foreign key refused | unit |
| AC-1, AC-2 | `src/modules/focus/presentation/expected-attention.response.dto.spec.ts` | `from` keeps order and exact keys `items`, `goalId`, `expectedAttention`; `100` kept | unit |
| AC-2 | `src/modules/goals/application/goal-references.spec.ts` | `prioritiesOf`: empty IDs -> empty Map, no read; both priorities per Goal; Goals once, then `ProjectReferences.prioritiesOf` once for distinct Projects, same `tx`; missing Goal plain `Error` naming the ID; no lock, day or history | unit, `update` |
| AC-2 | `src/modules/projects/application/project-references.spec.ts` | `prioritiesOf`: empty IDs no read; one call with caller Workspace and `tx`, keyed by ID; no lock or by-ID read; missing Project plain `Error` naming the ID | unit, `update` |
| AC-2, AC-5 | `src/modules/goals/infrastructure/prisma-goal-repository.priorities.int-spec.ts` | Active, Completed, archived Goal and a Goal of an archived Project returned with `projectId`; foreign and unknown IDs absent; no IDs `[]` | int |
| AC-2 | `src/modules/projects/infrastructure/prisma-project-repository.priorities.int-spec.ts` | `findPriorities`: Active and archived Project; foreign and unknown absent; no IDs `[]` | int |
| AC-2, AC-3, AC-5 | `src/modules/focus/application/get-expected-attention.int-spec.ts` | archived-Project, archived and Completed Goals counted (`50, 23, 27`); `100` and equal-Goal order `34, 33, 33`; plan confirmed with `ConfirmFirstPlan`, priorities changed by SQL, Expected moves `50/50 -> 58/42`, the four plan tables equal; unknown Goal not found; foreign Goal refused with exactly one `warn` (`userId`, `resourceType`, `resourceId`) | int |
| AC-1..AC-6 | `test/focus-expected-attention.e2e-spec.ts` | `200` exact keys, `no-store`, `50, 23, 27`; reversed `27, 23, 50`; one Goal `100`; five equal `20`; upper-case `goalId` lower-cased; archived-Project, archived and Completed Goal count; priority change after a confirmed plan moves Expected `50/50 -> 48/52` while `GET /focus/plans/{week}` body and plan rows stay equal; `400` no key `is_array`, 6 `array_max_size`, repeat in another case `array_unique`, bad ID `is_uuid` (each `fieldErrors` keys `['goalId']`, `toContain`); `401 session_invalid` (no / garbage token); `404 goal_not_found`; `403 forbidden` with one `warn` line; first refused Goal decides | e2e |
| contract, AC-4..AC-6 | `test/openapi.e2e-spec.ts` | `getExpectedAttention` GET: query `goalId` required, `array` of uuid strings, `minItems` 1, `maxItems` 5, `explode` not `false`; `200` -> `ExpectedAttentionResponseDto` + `Cache-Control`; `400/401/403/404` -> `ApiError`; required sets of both DTOs | e2e, `update` |
| support | `test/support/goal-references-fakes.ts` | `priorityRows`, `projectPriorities` options; fake `GoalRepository.prioritiesOf` and `ProjectReferences.prioritiesOf` (setup only, existing options unchanged) | support, `update` |

Notes:

- `AC-6` `session_expired` is not retested: `session-guard.e2e-spec.ts` owns the guard; the route
  uses the same `SessionGuard`.
- `Cache-Control: no-store` is asserted on the `200` answers (e2e, OpenAPI header); the spec's
  decorator is `@Header`, whose effect on error answers is not part of the contract tested here.
- The drift check of `openapi.e2e-spec.ts` passes now and needs `openapi:generate` after the
  implementation (plan Checks).
- No shared vectors (spec, Shared vectors: none). No deferred manual check.

## Stubs

Only so the tests compile and fail at the call (`not implemented`); IMPLEMENTATION fills them:

- `src/modules/focus/domain/expected-attention.ts`: `expectedAttentionOf` throws.
- `src/modules/focus/application/get-expected-attention.ts`: `GetExpectedAttention` (planned
  constructor), `execute` rejects.
- `src/modules/focus/presentation/expected-attention.query.dto.ts`: `ExpectedAttentionQueryDto`
  with no decorators.
- `src/modules/focus/presentation/expected-attention.response.dto.ts`: both response DTOs, `from`
  throws.
- `src/modules/goals/application/goal-references.ts`: type `GoalPriorities` (exported in
  `goals/contracts/index.ts`) and `GoalReferences.prioritiesOf` rejects.
- `src/modules/projects/application/project-references.ts`: `ProjectReferences.prioritiesOf` rejects.
- `src/modules/goals/infrastructure/prisma-goal-repository.ts`: `prioritiesOf` rejects.
- `src/modules/projects/infrastructure/prisma-project-repository.ts`: `findPriorities` rejects.

The abstract `prioritiesOf` / `findPriorities` on the two ports are NOT added (plan Impact: they
need a stub in about 20 existing fakes); the implementor adds them with those stubs. The new
fakes in `goal-references-fakes.ts`, `project-references.spec.ts` already implement them.

## Red run

Each command from `apps/api/`; all new tests fail, every pre-existing test passes.

- `pnpm test`: exit 1; 57 failed, 3329 passed (3386); only the 6 new or extended unit files fail:
  - `expected-attention.spec.ts` (24): `expected-attention.ts:7` throws `not implemented`.
  - `get-expected-attention.spec.ts` (7): `execute` rejects `not implemented`; the refusal cases
    expect the `WorkspaceResourceNotFoundError` / `WorkspaceAccessDeniedError`, received
    `not implemented`.
  - `expected-attention.query.dto.spec.ts` (15): the undecorated DTO is refused as a non-whitelisted
    property or accepts nothing it should; assertion on `goalId` value / `fieldErrors` keys.
  - `expected-attention.response.dto.spec.ts` (2): `from` throws `not implemented`.
  - `goal-references.spec.ts` (5), `project-references.spec.ts` (4): `prioritiesOf` rejects
    `not implemented` at the call.
- `pnpm exec vitest run --config ./vitest.config.integration.ts <the 3 new int-specs>`: exit 1;
  12 failed (4 goals repository, 3 projects repository, 5 use case): the repository stubs and `GetExpectedAttention.execute`
  reject `not implemented`; the foreign / unknown-Goal cases expect the workspace errors, received
  `not implemented`. Arrange steps (seeding, `ConfirmFirstPlan`) ran.
- `pnpm exec vitest run --config ./vitest.config.e2e.ts test/focus-expected-attention.e2e-spec.ts test/openapi.e2e-spec.ts`:
  exit 1; 20 failed, 49 passed. 19 in the new file: `404` received for the missing route where
  `200`, `400`, `401`, `403` is expected, and `{ code: 'route_not_found' }` where
  `{ code: 'goal_not_found' }` is expected; the plan-confirmed case confirms (`201`) and reads the
  plan, then fails at the first Expected read (`items` undefined). 1 in `openapi.e2e-spec.ts`:
  `operationId` undefined -> `getExpectedAttention`. The drift check passes.
- `pnpm typecheck`, `pnpm lint` (oxlint): exit 0, no warning. `node scripts/pattern-check.mjs --gate`:
  nothing found. Prettier check of the changed files: clean.

## Green on entry

Re-entry (`test_gap` from IMPLEMENTATION): the one corrected test passes on entry, because the
code already does the behavior; only its expected values were wrong.

- `test/focus-expected-attention.e2e-spec.ts`, "follows a changed Project and Goal priority and
  leaves the plan as it was" (AC-3): `pnpm exec vitest run --config ./vitest.config.e2e.ts
  test/focus-expected-attention.e2e-spec.ts` → exit 0, 19 passed.

## Feedback addressed

- **test_gap (AC-3 e2e expects 58/42):** expected values fixed to `48, 52`; setup kept. There
  each Goal has its own Project and only Goal A's Project (P1 -> P3) and Goal (P2 -> P1) change.
  BR-023 (spec Domain rules): A (P3,P1) `w = 4·1 + 6·3 = 22`, B (P1,P2) `w = 4·3 + 6·2 = 24`,
  `S = 46`; floors `47, 52`, remainders `38, 8`, the missing 1 goes to A → `48, 52`. The pair
  also tells the two changes apart (Goal only → `56, 44`; Project only → `40, 60`), so the test
  shows both new priorities are used. The int-spec's `58/42` (one shared Project) is unchanged.
- No other test changed; Prettier check and `pattern-check --gate` clean.

## Test file hashes

| Test file | SHA-256 |
| --- | --- |
| `src/modules/focus/domain/expected-attention.spec.ts` | 650f38f9817411dc9db5154c2b5e610dfb7511098209e0fd0dc5112db8cb99cd |
| `src/modules/focus/application/get-expected-attention.spec.ts` | 680b8cd97ea3e7a90964f60f94d44bf8e669e8caaffb08f7bae0a0a1a825a590 |
| `src/modules/focus/application/get-expected-attention.int-spec.ts` | b5658d00e9672fde68241cc28fa65f06e47f67df59591be8383e330309781aba |
| `src/modules/focus/presentation/expected-attention.query.dto.spec.ts` | 5d2033894d2238388cbd4fd7143ee2e626ad08552600598edcd3f053fcee4678 |
| `src/modules/focus/presentation/expected-attention.response.dto.spec.ts` | 073096498b622cfc8f36269e1ff79164138ea14623ce5f41bbb59bcef959975e |
| `src/modules/goals/application/goal-references.spec.ts` | c2db1a28cc0477cd5f9ff810ee498ff02c9c71ce1420018da12a95d329c08a34 |
| `src/modules/projects/application/project-references.spec.ts` | 34a5848bd141d479930ec8aa5a1c2924dcae12c1acc8e3f2010422dbb5ab64b5 |
| `src/modules/goals/infrastructure/prisma-goal-repository.priorities.int-spec.ts` | 3dbc30e32930509c92b1405f656bc94e61b61b87a5ca915c2aeb04381efd5398 |
| `src/modules/projects/infrastructure/prisma-project-repository.priorities.int-spec.ts` | 6d3ab893f6116ad44c93b770b87bd6b321e76074d1e91bb049ffe9f2e2fa9fee |
| `test/focus-expected-attention.e2e-spec.ts` | d847c1aa3f48a1a2038f2aa417030332bcecf7c407ec44480d7f764087b0d0ab |
| `test/openapi.e2e-spec.ts` | 54e0c46692cc5c9c226e3e1b77de80388b545126fcd52a153477ce84c955de80 |
| `test/support/goal-references-fakes.ts` | 35ccb03769e041052df8b78dd6781c1895efeb6da96ed67cd93528b4ae14d6bc |
