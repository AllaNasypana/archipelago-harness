---
artifact_type: test_report
story: US-06-09-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-15T22:30:00Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-06/US-06-09-api/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-09-api/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-09-api/plan.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-03-api/spec.md, version: 2 }
---

# US-06-09-api — Tests

## Tests

| AC                   | Test file                                                              | Test name (short)                                                                                                                                  | Level |
| -------------------- | ---------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- | ----- |
| AC-1                 | `apps/api/src/modules/focus/application/get-carry-forward.spec.ts`     | answers the Current plan of the preceding week; zone of the preceding week, not the asked one                                                      | unit  |
| AC-2                 | same                                                                   | plan null with preceding Monday and zone, older week planned; only asked week and source read                                                     | unit  |
| AC-5                 | same                                                                   | asked week planned → source not read; it.each current − 1 / current / + 4 / + 5, each with preceding plan → carried only for the middle two; clock | unit  |
| AC-4, AC-6           | same                                                                   | both reads for caller Workspace, one transaction, `writes` 0                                                                                       | unit  |
| AC-1                 | `apps/api/src/modules/focus/application/get-carry-forward.int-spec.ts` | only the Current version's Goals in order, stored allocations, rows and `weeks` unchanged                                                          | int   |
| AC-3                 | same                                                                   | Completed, archived, archived-Project Goal: live flags, stored allocation, rows unchanged                                                          | int   |
| AC-2                 | same                                                                   | preceding week empty, week before planned → plan null                                                                                              | int   |
| AC-5                 | same                                                                   | plannable week already planned → plan null                                                                                                         | int   |
| AC-6                 | same                                                                   | another Workspace's plan for the source Monday → plan null                                                                                         | int   |
| AC-1, AC-3, AC-4     | `apps/api/test/focus-carry-forward.e2e-spec.ts`                        | exact keys, order [c, a, b], live names and flags, totals, `no-store`, tables unchanged                                                            | e2e   |
| AC-3                 | same                                                                   | Goal under an archived Project carried with stored allocation                                                                                      | e2e   |
| AC-1                 | same                                                                   | Europe/Kyiv zone carried; current + 4 with current + 3; current with current − 1 (clock moved back)                                                | e2e   |
| AC-2                 | same                                                                   | no source plan, older week planned → plan null, preceding Monday, Kyiv zone                                                                        | e2e   |
| AC-5                 | same                                                                   | asked week planned (source planned); current + 5 (current + 4 planned); past week current − 1 (current − 2 planned, N1) → 200 plan null           | e2e   |
| AC-6                 | same                                                                   | other Workspace → plan null; 401 (no / garbage token); 400 `week` `monday` / `calendar_date` x3                                                    | e2e   |
| contract, AC-6       | `apps/api/test/openapi.e2e-spec.ts`                                    | `getCarryForward`: path `week`, 200 `WeeklyPlanResponseDto` + Cache-Control, 400/401 `ApiError` (new `it`, existing file `update`)                 | e2e   |

Clock (plan N1): `confirmIn` signs in on START (`weekCaller`), sets the clock inside the week to
confirm, restores START in `finally`. Confirming with a time before START works (the token has no
`nbf`); a time after START by more than 15 minutes would expire it, so the carried-plan case uses
START + 10 minutes. Arrange passes in every e2e case (no 401 at the confirm).

## Stubs

- `apps/api/src/modules/focus/application/get-carry-forward.ts`: `GetCarryForward` with the planned
  constructor and `execute` signature, rejecting `not implemented`. IMPLEMENTATION fills it and adds
  the provider and the controller route (not stubbed: the e2e fails with 404 until then).

## Red run

- `pnpm exec vitest run src/modules/focus/application/get-carry-forward.spec.ts`: exit 1, 10 of 10
  fail at the stub call (`not implemented`).
- `vitest run --config ./vitest.config.integration.ts .../get-carry-forward.int-spec.ts`: exit 1,
  5 of 5 fail at the stub call after the seed arrange passed.
- `vitest run --config ./vitest.config.e2e.ts test/focus-carry-forward.e2e-spec.ts`: exit 1, 16 of 16
  fail at the HTTP assertion (404 → 200 / 401 / 400): the route is missing.
- `test/openapi.e2e-spec.ts`: the new `it` fails (`operationId` undefined → `getCarryForward`); the
  other tests pass.
- `pnpm lint`, `pnpm typecheck` (api): clean. `node scripts/pattern-check.mjs --gate`: 0 lines.

## Test file hashes

| Test file                                                              | SHA-256                                                            |
| ---------------------------------------------------------------------- | ------------------------------------------------------------------ |
| `apps/api/src/modules/focus/application/get-carry-forward.spec.ts`     | 30324db587fb821e0f441413a980f87b5d168d43ddf5771b6f9786209ed75c19 |
| `apps/api/src/modules/focus/application/get-carry-forward.int-spec.ts` | d2b6b13b4fab8adf708b56537ff66adbbd14a7eb5643e3852dbfe0aba3a81afd |
| `apps/api/test/focus-carry-forward.e2e-spec.ts`                        | 91b4dbd01173a48e89ebf14e976fb4939b8067d23dcda4ac28807fe670fee157 |
| `apps/api/test/openapi.e2e-spec.ts`                                    | 06491bc58991c65064bf3fe576382137c1f2ac61011874487b92ac34bab2bd9d |
