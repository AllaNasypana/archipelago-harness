---
artifact_type: implementation_plan
story: US-00-17-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-11-30T14:37:00Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-00/US-00-17-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-17-web/context.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-17-web/spec.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-17-web/spec-review.md, version: 1 }
---

## Approach

One test file is rewritten in place: `apps/web/src/app/api/projects/[id]/route.int-spec.ts`. It
copies the shape of `auth/sign-out/route.int-spec.ts` (seed a session row in `archipelago_bff_test`
with `createSession`, `vi.stubGlobal('fetch', fetchMock)`, `vi.unstubAllGlobals()` after each test).
The `register` and `createProject` imports and the registration `beforeAll` go. Each case queues
the NestJS replies it needs and asserts the request `fetch` received plus the mapped answer; the
rename and stale cases read back through `getProject` on a mocked GET. Nothing in production code
changes (spec Summary, R7), so no new layer, helper module or dependency is added.

Spec-review notes the plan settles (all non-blocking, TEST_FIRST applies them):

- F1: the AC-5 GET reply uses `version: 3` (the start version), so "unchanged name and version" holds.
- F2: `fetch` call counts are 0 for AC-3, 1 for AC-4 and AC-6, 2 for AC-2 and AC-5.
- F3: story AC-1 → spec AC-1; story AC-2 → spec AC-2..AC-6; story AC-3 → spec AC-7. The matrix below uses spec IDs.

## Changes

| #   | File (create / modify)                                                                                                         | What and why                                                                                                                                                                                                                                                                                                                                                                                                                                                         | AC           |
| --- | ------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------ |
| 1   | `apps/web/src/app/api/projects/[id]/route.int-spec.ts` (modify, rewritten; role: test; keep `// @vitest-environment node`)   | Keep mocks `next/headers` → `state.jar.store`, `next/server` `connection`; keep imports `getProject`, `getPrisma`, `createSession`, `fakeCookies`, `PATCH`. Drop `register`, `createProject`, `run`, `projectId`, `otherName`, `version` state, registration `beforeAll`. Add constants (`ID`, `USER_ID`, `ACCESS`, `REFRESH`, `COOKIE`, `origin`, `apiUrl`), `fetchMock = vi.fn<typeof fetch>()`, helpers `seed(): Promise<void>`, `nestProject(overrides): object`, `nest(status: number, body: unknown): void`, `patch(body): Promise<Response>`, `sentToNest(expected: object): void`, then the five cases of spec "Per case" (AC-6 as `it.each`). `beforeEach`: reset mock, stub `fetch`, delete `bff.session` rows, `seed()`. `afterEach`: `vi.unstubAllGlobals()`. `afterAll`: `$disconnect()`. | AC-1..AC-6   |
| 2   | `docs/stories/epic-00/US-00-17-web/implementation.md` (written by IMPLEMENTATION, not a code change)                           | Records AC-7 evidence: NestJS stopped, `pnpm db:up`, `pnpm --filter @archipelago/web test:int` exit code and summary line; `grep` result over `apps/web/src/**/*.int-spec.ts` for `API_BASE_URL` and `fetch`.                                                                                                                                                                                                                                                         | AC-7         |

No other file changes: `route.ts`, `get-project.ts`, `update-project.ts`, `fake-cookies` and
`route.spec.ts` stay as they are. Promotion to `12-tests.md` happens at HUMAN_ACCEPTANCE, not here.

## Impact

- Only `route.int-spec.ts` changes. `test:int` stops creating users and Projects in the `app`
  schema; it writes only `bff.session` rows in `archipelago_bff_test` (setup fails closed elsewhere).
- Other int specs run in the same DB: the `DELETE FROM "bff"."session"` in `beforeEach` is the same
  as in `sign-out`, so no new interaction (the sign-out spec already does it).
- The read-back asserts the `getProject` adapter and Bearer wiring, not stored state (spec Open
  points); persistence stays in `apps/api/test/projects-update.e2e-spec.ts`.
- Behavior that must not change: `route.spec.ts` unit cases and the production handler.

## Migration

None. No Prisma change.

## Decisions

- No library, pattern or Next.js API is introduced; `fetch` is stubbed with Vitest's
  `vi.stubGlobal` as in `sign-out`, so no Next docs citation is needed. `next/server`
  `connection` stays mocked as in the current file.
- `seed()` uses a 15-minute `accessTokenExpiresAt` so no refresh `fetch` occurs (spec A2).
- Fixed UUIDs for `ID` and `USER_ID`; no ADR is needed.

## AC → test matrix

| AC   | Test level               | Test file                                                  | Cases (incl. boundaries)                                                                                                                              |
| ---- | ------------------------ | ---------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC-1 | integration (route, DB)  | `apps/web/src/app/api/projects/[id]/route.int-spec.ts`     | file stubs `fetch`, unstubs after each test, imports no `register`/`createProject`; whole file passes with NestJS stopped (proved by AC-7 run)        |
| AC-2 | same                     | same                                                       | rename 200 `{ id }`; PATCH URL, method, Bearer ACCESS, body keys exactly `name, description, priority, version` (3); read-back GET name `Renamed`, version 4; 2 calls |
| AC-3 | same                     | same                                                       | name `"F"` (boundary below min) → 400 `validation_failed`, `fieldErrors.name` non-empty; 0 calls                                                      |
| AC-4 | same                     | same                                                       | mocked 409 `project_name_taken` → 409 same code, `fieldErrors.name` non-empty; request shape as AC-2; 1 call                                          |
| AC-5 | same                     | same                                                       | old version 2, mocked 409 `stale_write` → 409 body equals `{ code: 'stale_write' }` (no `fieldErrors`); request carries version 2; read-back name `Original`, version 3; 2 calls |
| AC-6 | same (`it.each`)         | same                                                       | 200, 400 `validation_failed`, 409 `project_name_taken`, 409 `stale_write` → status never 500; 1 call each                                             |
| AC-7 | manual-free command + grep | `implementation.md` evidence (no new test file)          | `test:int` exit 0 with nothing on `API_BASE_URL`; grep shows every NestJS-calling int spec stubs `fetch` (3 specs make no NestJS call: `session-repository`, `google-flow-repository`, `auth/google/start`) |

## Checks

- `pnpm db:up`, then with NestJS stopped: `pnpm --filter @archipelago/web test:int` (exit 0, every int spec passes).
- `grep -rLE "stubGlobal\('fetch'" apps/web/src --include=*.int-spec.ts` lists only the three non-NestJS specs, and `grep -rn "register\|createProject" "apps/web/src/app/api/projects/[id]/route.int-spec.ts"` finds nothing.
- `pnpm --filter @archipelago/web prisma:generate`, then `pnpm --filter @archipelago/web lint`, `typecheck`, `test`; `pnpm format:check`.
