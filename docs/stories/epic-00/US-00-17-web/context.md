---
artifact_type: context
story: US-00-17-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-11-30T14:30:47Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-00/US-00-17-web/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: apps/web/AGENTS.md, commit: 6713c3d23d6b }
  - { path: apps/web/docs/web-patterns.md, commit: 6e8712bb30ba }
  - { path: docs/architecture/module-map.md, commit: 53bf44b262fc }
  - { path: apps/web/docs/patterns/12-tests.md, commit: 6e8712bb30ba }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: 53bf44b262fc }
  - { path: apps/web/docs/patterns/07-bff-errors.md, commit: 89d0ba7218f8 }
  - { path: apps/web/docs/patterns/11-bff-session.md, commit: 5e4fe4e1f4bc }
---

# US-00-17-web — Context

## Story in one line

Rewrite the one web integration spec that calls a live NestJS
(`apps/web/src/app/api/projects/[id]/route.int-spec.ts`, from US-02-04-web AC-7) so that it stubs
`fetch` to NestJS like the other web `*.int-spec.ts` files, keeps its five cases as "request sent
to NestJS + answer mapped back", and `test:int` needs only the database. Test-only; no UI, no
copy, no production code expected.

## Sources

### docs/stories/epic-03/decisions.md

#### D-03-01 — item 7

> 7. **Web integration test on a mocked fetch** (EPIC-02 epic-review F3): `apps/web/src/app/api/projects/[id]/route.int-spec.ts` stops calling a live NestJS → US-00-17-web.

### docs/stories/epic-02/epic-review.md

#### F3

> | F3 | medium | Fit / Promotion | `apps/web/src/app/api/projects/[id]/route.int-spec.ts`; `apps/web/docs/patterns/12-tests.md`; `AGENTS.md` §6 | **Still open.** Web `test:int` needs a running NestJS and leaves users and Projects in the dev `app` database. This run did so again. | Human: decide the test level. Either document it in `12-tests.md` and AGENTS.md §6, or add a web story that isolates the test. |

### docs/stories/epic-02/US-02-04-web/spec.md

#### AC-7 (the cases the spec covers today)

> - **AC-7** Given the running NestJS API, when the BFF `PATCH /api/projects/<id>` gets a valid rename of my Project, then it answers `200 { id }` and the Project then carries the new name and `version` + 1; an invalid name gives `400 validation_failed` with `fieldErrors.name`, a taken name `409 project_name_taken` with `fieldErrors.name`, an old `version` `409 stale_write`; never `500 unexpected`. _(HUMAN_ACCEPTANCE 2026-11-27T18:43:24Z item 1, clarification feedback, PRJ-AC-019, PRJ-AC-040, ADR-012)_

### docs/product/archipelago-business-requirements.md

#### FR-014

> - **Acceptance criteria:** Only Active Projects; Priority change updates recommendations but not saved plan versions; archived-meanwhile update is rejected.

### docs/adr/ADR-001-web-testing.md

#### Decision 2 — BFF route handlers

> - BFF route handlers: request mapping and error mapping, with the NestJS client mocked.

### docs/adr/ADR-012-optimistic-concurrency.md

#### Decision — Refusal

> **Refusal.** A stale write is `409 stale_write` in the ADR-008 format, with no `fieldErrors` and no copy of the current state.

## Existing code

| What                                                                                                                                                                                                                                                                                                                                                                                                     | Where                                                                                    | Use                                                                                                     |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| Spec to rewrite: `beforeAll` registers a user (`register` route) and creates two Projects (`createProject` route) through the real NestJS; 5 cases (rename 200 + `version`+1 read back with `getProject`; `"F"` → 400 `validation_failed` + `fieldErrors.name`; other name → 409 `project_name_taken` + `fieldErrors.name`; old version → 409 `stale_write`, name not stored; no 500 over four requests) | `apps/web/src/app/api/projects/[id]/route.int-spec.ts`                                   | rewrite in place; mocks of `next/headers` (`fakeCookies`) and `next/server` `connection` stay           |
| Handler under test: `PATCH = withSameOrigin(...)`, `parseUpdateProjectBody` → `updateProject(id, data)` → `200 { id }` or `sessionFailureResponse(result)`                                                                                                                                                                                                                                               | `apps/web/src/app/api/projects/[id]/route.ts`                                            | unchanged                                                                                               |
| NestJS adapter: `PATCH ${API_BASE_URL}/api/v1/projects/{id}`, `Authorization: Bearer <access>`, body `{ name, description, priority, version }`, `cache: 'no-store'`; 200 body must pass `isProjectBody`; expected failures 401 `session_invalid`/`session_expired`, 409 `project_name_taken` (adds `fieldErrors.name`), `stale_write`, `project_archived`; fields `name`, `description`, `priority`     | `apps/web/src/lib/api/update-project.ts`, `isProjectBody` in `lib/api/get-project.ts`    | the mocked NestJS replies must satisfy it                                                               |
| Access token read from the stored session; a near-expiry token triggers a refresh call to NestJS                                                                                                                                                                                                                                                                                                         | `apps/web/src/lib/api/live-access-token.ts`, `refresh-session.ts`                        | seed the session with `accessTokenExpiresAt` well ahead so no refresh `fetch` happens                   |
| Reference shape of a fetch-mocked int spec: `const fetchMock = vi.fn<typeof fetch>()`, `vi.stubGlobal('fetch', fetchMock)` in `beforeEach`, `vi.unstubAllGlobals()` in `afterEach`; session seeded with `createSession({...})` into `archipelago_bff_test`, cookie taken from `state.jar.setCalls`; asserts URL, method and body of the NestJS call                                                      | `apps/web/src/app/api/auth/sign-out/route.int-spec.ts`, `auth/sign-in/route.int-spec.ts` | copy the shape                                                                                          |
| Unit spec of the same handler (session repository mocked, `fetch` mocked, `nestProject` fixture): forwarding, body rebuild, 400/409 mapping, session-ended, privacy                                                                                                                                                                                                                                      | `apps/web/src/app/api/projects/[id]/route.spec.ts`                                       | the int spec differs only by the real session store; do not duplicate its unit cases beyond AC-7's five |
| Int config: `environment: 'node'`, `include: src/**/*.int-spec.ts`, `APP_ORIGIN` and `API_BASE_URL` defaults, global setup creates/migrates `archipelago_bff_test`, setup file fails closed on any other DB, `fileParallelism: false`                                                                                                                                                                    | `apps/web/vitest.config.integration.ts`, `src/test/test-database*.ts`                    | unchanged                                                                                               |
| Status of the other int specs: 8 of 11 stub `fetch`; `lib/db/session-repository`, `lib/db/google-flow-repository` and `auth/google/start` make no NestJS call (no `fetch`/`API_BASE_URL` in them)                                                                                                                                                                                                        | `apps/web/src/**/*.int-spec.ts`                                                          | after this story no int spec reaches NestJS                                                             |
| Real-NestJS proof of the same behaviour (200 + version+1, `project_name_taken`, `stale_write` changes nothing, `validation_failed`)                                                                                                                                                                                                                                                                      | `apps/api/test/projects-update.e2e-spec.ts`                                              | the "stored" checks dropped from the web spec are covered here (story Notes)                            |

## Answered by the repository

| #   | Question                                                                 | Answer                                                                                                                          | Source                                                                   |
| --- | ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| R1  | How is `fetch` to NestJS mocked?                                         | `vi.fn<typeof fetch>()` + `vi.stubGlobal('fetch', …)` per test, `vi.unstubAllGlobals()` after                                   | `auth/sign-out/route.int-spec.ts`                                        |
| R2  | How does the spec get a session without NestJS?                          | `createSession` writes the row in `archipelago_bff_test`; the cookie comes from the fake jar                                    | `auth/sign-out/route.int-spec.ts`; `12-tests.md` (int specs)             |
| R3  | Can a web int spec write to the `app` schema other than via NestJS HTTP? | No: the int run uses `archipelago_bff_test` and fails closed on any other DB; web never reads/writes `app`                      | `vitest.config.integration.ts`, `test-database.setup.ts`; AGENTS.md §3.4 |
| R4  | So how is AC-3 shown?                                                    | No int spec calls NestJS (all `fetch` calls stubbed) → a run of `test:int` with NestJS stopped passes and cannot write to `app` | R3; the table above                                                      |
| R5  | Is the registered user / created Project still needed?                   | No: IDs are fixed UUIDs, the Project exists only in the mocked NestJS reply                                                     | `route.spec.ts` (`ID`, `nestProject`)                                    |
| R6  | Where does the rule "web int specs mock `fetch` to NestJS" go?           | `apps/web/docs/patterns/12-tests.md`, at HUMAN_ACCEPTANCE (Promote)                                                             | story Notes; F3                                                          |
| R7  | Production code change?                                                  | None expected; the handler and adapter already work with a stubbed `fetch` (the unit spec proves it)                            | story Notes; `route.spec.ts`                                             |

## Questions for the human

### Q1 [acceptance] — blocking

- **Question:** AC-7 of US-02-04-web also checked NestJS state: after a rename the Project "carries the new name and `version` + 1" (read back with `getProject`), and after `stale_write` the name was not stored. With `fetch` mocked those are only the mocked replies. Is AC-2 met by asserting the request the handler sends (URL `/api/v1/projects/<id>`, `PATCH`, Bearer of the stored session, body `{ name, description, priority, version }`) and the answer it maps back, with the stored effects left to `apps/api/test/projects-update.e2e-spec.ts`?
- **Why it matters:** decides whether the spec keeps a "read back" step (it cannot without NestJS) and what TEST_FIRST asserts per case.
- **Recommended:** yes; the story Notes already place the end-to-end proof in the api e2e tests, and ADR-001 Decision 2 makes request and error mapping the web's test duty.

### Q2 [acceptance] — non-blocking

- **Question:** AC-3 ("no web int spec writes to the `app` schema"): is recorded evidence enough — `pnpm --filter @archipelago/web test:int` passing with NestJS stopped, plus every NestJS-calling int spec stubbing `fetch` — or should the int setup add a guard that fails any unstubbed `fetch` to `API_BASE_URL`?
- **Why it matters:** a guard is a change to shared test setup (`src/test/`), keeps future specs from regressing, but touches the other 11 specs' environment.
- **Recommended:** evidence only (the run with NestJS stopped); the rule promoted to `12-tests.md` keeps future specs in line. A guard is a separate change if wanted.

### Q3 [scope] — non-blocking

- **Question:** the fifth case ("never answers 500 for these valid requests") targeted a stale `next dev` throwing before the adapter (US-02-04-web spec → "The 500 on rename"). Keep it, as "no 500 for NestJS 200, 400, 409 `project_name_taken` and 409 `stale_write` replies", or drop it as covered by the four specific cases?
- **Why it matters:** AC-2 says every current case stays covered.
- **Recommended:** keep it, with mocked replies; it costs one `it.each` and matches AC-2 literally.

## Needs an ADR

None.

## Drift

None.

## Mockups (web)

None: the story changes no screen.
