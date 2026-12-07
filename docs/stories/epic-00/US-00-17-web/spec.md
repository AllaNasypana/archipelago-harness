---
artifact_type: specification
story: US-00-17-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-11-30T15:10:00Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-00/US-00-17-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-17-web/context.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-17-web/clarification.md, version: 1 }
---

# US-00-17-web — Run the Edit Project BFF integration test on a mocked fetch

## Summary

`apps/web/src/app/api/projects/[id]/route.int-spec.ts` stops calling a live NestJS. It seeds a
session in `archipelago_bff_test`, stubs `fetch` to NestJS, and keeps its five cases as "request
sent to NestJS + answer mapped back". `pnpm --filter @archipelago/web test:int` then needs only the
database and writes nothing to the `app` schema. Test-only; no production code changes.

## Acceptance criteria

- **AC-1** Given `route.int-spec.ts`, when it runs, then it stubs `fetch` (`vi.fn<typeof fetch>()`,
  `vi.stubGlobal`, `vi.unstubAllGlobals` after each test), no longer imports the `register` or
  `createProject` routes, and passes with NestJS stopped. _(EPIC-02 epic-review F3, D-03-01 item 7, R1)_
- **AC-2** Given a valid rename, when `PATCH` runs against a mocked NestJS 200, then `fetch` is
  called once with `PATCH <API_BASE_URL>/api/v1/projects/<id>`, `Authorization: Bearer <stored
access token>` and body `{ name, description, priority, version }`; the answer is `200 { id }`;
  and a following `getProject(id)` against a mocked NestJS GET reply returns the new name and
  `version` + 1. _(FR-014, US-02-04-web AC-7, C1)_
- **AC-3** Given the name `"F"`, when `PATCH` runs, then the answer is `400 validation_failed` with
  `fieldErrors.name`, and `fetch` is not called (the BFF Zod mirror refuses it before NestJS, as
  `route.spec.ts` already proves for `"A"`). _(US-02-04-web AC-7, C1)_
- **AC-4** Given a mocked NestJS `409 project_name_taken`, when `PATCH` runs, then the request
  matches AC-2's shape and the answer is `409 project_name_taken` with `fieldErrors.name`.
  _(US-02-04-web AC-7, PRJ-AC-019, C1)_
- **AC-5** Given an old `version` and a mocked NestJS `409 stale_write`, when `PATCH` runs, then the
  request carries that old `version`, the answer is `409 stale_write` with no `fieldErrors`, and a
  following `getProject(id)` against a mocked GET reply returns the unchanged name and version.
  _(US-02-04-web AC-7, PRJ-AC-040, ADR-012, C1)_
- **AC-6** Given mocked NestJS replies 200, 400 `validation_failed`, 409 `project_name_taken` and
  409 `stale_write` for a valid request, when `PATCH` runs for each, then the status is never `500`.
  _(US-02-04-web AC-7, C3)_
- **AC-7** Given NestJS is stopped, when `pnpm --filter @archipelago/web test:int` runs, then every
  int spec passes, and no `*.int-spec.ts` reaches NestJS: each one that calls it stubs `fetch`.
  _(EPIC-02 epic-review F3, AGENTS.md §3.4, C2, R3, R4)_

## Out of scope

- Production code in `apps/web` (R7); the handler and adapters are unchanged.
- A guard in `src/test/` that fails an unstubbed `fetch` (C2).
- Stored-state proof against a real NestJS: stays in `apps/api/test/projects-update.e2e-spec.ts`.
- Duplicating the unit cases of `route.spec.ts` (origin, session ended, privacy, 403/404/500 maps).
- ADR-001 Decision 2 and FR-014 (Active-only rule, archived refusal): met by the mapping tests above
  and `route.spec.ts`; no new behavior.
- Promoting the rule to `12-tests.md`: done at HUMAN_ACCEPTANCE (AGENTS.md §8, Promote).

## Design — web

| Section       | Content                                                                                                                                                                                                                                                                                                                                                                                                                        |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Route         | None added. Under test: `PATCH` of `app/api/projects/[id]/route.ts` (unchanged); no Next.js API or file convention is introduced, so no Next docs citation is needed.                                                                                                                                                                                                                                                          |
| Components    | One file rewritten in place: `apps/web/src/app/api/projects/[id]/route.int-spec.ts` (`// @vitest-environment node` kept). Mocks kept: `next/headers` → `state.jar.store`, `next/server` `connection`. Removed: imports of `register`, `createProject`; `run`, `projectId`, `otherName`, `version` state; `beforeAll` registration. Kept: `@/lib/api/get-project`, `@/lib/auth/session` `createSession`, `@/test/fake-cookies`. |
| Form          | None.                                                                                                                                                                                                                                                                                                                                                                                                                          |
| UI states     | None.                                                                                                                                                                                                                                                                                                                                                                                                                          |
| Design        | None: no screen changes; no mockups.                                                                                                                                                                                                                                                                                                                                                                                           |
| Strings       | None: no `en`/`uk` keys.                                                                                                                                                                                                                                                                                                                                                                                                       |
| Accessibility | Not applicable.                                                                                                                                                                                                                                                                                                                                                                                                                |

### BFF and data — test structure

Shape copied from `auth/sign-out/route.int-spec.ts` (R1, R2). Constants: `ID` a fixed UUID,
`USER_ID` a fixed UUID, `ACCESS`/`REFRESH` secret-looking strings, `COOKIE = '__Host-session'`,
`origin = process.env.APP_ORIGIN`, `apiUrl = ${process.env.API_BASE_URL}/api/v1/projects/${ID}`.

| Part                 | Content                                                                                                                                                                                                                                                                                                               |
| -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `seed()` helper      | As in sign-out: fresh jar, `createSession({ userId, accessToken: ACCESS, refreshToken: REFRESH, expiresAt: now + 1 day, accessTokenExpiresAt: now + 15 min })`, read the id from `state.jar.setCalls`, rebuild the jar with the cookie. 15 min is beyond `RENEW_BEFORE_MS` (30 s), so no refresh `fetch` occurs (A2). |
| `beforeEach`         | `fetchMock.mockReset()`, `vi.stubGlobal('fetch', fetchMock)`, `DELETE FROM "bff"."session"` (the `archipelago_bff_test` table), then `await seed()`.                                                                                                                                                                  |
| `afterEach/afterAll` | `vi.unstubAllGlobals()`; `getPrisma().$disconnect()`.                                                                                                                                                                                                                                                                 |
| Fixtures             | `nestProject(overrides)` returns a body passing `isProjectBody`: `id`, `name`, `description: null`, `priority: 'P2'`, `status: 'active'`, `version`, `createdAt`. Helper `nest(status, body)` queues `fetchMock.mockResolvedValueOnce(new Response(JSON.stringify(body), { status }))`.                               |
| `patch(body)` helper | Builds a `Request` to `${origin}/api/projects/${ID}` with `content-type: application/json` and `origin`, calls `PATCH(request, { params: Promise.resolve({ id: ID }) })`.                                                                                                                                             |
| `sentToNest()`       | Asserts `fetchMock` call 0: URL `apiUrl`, `method: 'PATCH'`, `Authorization: Bearer ACCESS`, parsed body equals the expected `{ name, description, priority, version }` and has no other key.                                                                                                                         |

Per case (valid body: `{ name, priority: 'P2', description: null, version }`; start version 3):

| AC   | Queued NestJS replies (in order)                                                                                                                                               | Asserted                                                                                                                                                                                       |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC-2 | PATCH 200 `nestProject({ name: 'Renamed', version: 4 })`; then GET 200 same body                                                                                               | `sentToNest()` with the rename and `version: 3`; `200`, `{ id: ID }`; then `getProject(ID)` is ok with `name 'Renamed'`, `version 4`; `fetchMock` call 1 is `GET apiUrl` with the same Bearer. |
| AC-3 | none                                                                                                                                                                           | `400`, `code 'validation_failed'`, `fieldErrors.name` non-empty; `fetchMock` not called.                                                                                                       |
| AC-4 | PATCH 409 `{ code: 'project_name_taken', fieldErrors: { name: ['project_name_taken'] } }`                                                                                      | `sentToNest()`; `409`, `code 'project_name_taken'`, `fieldErrors.name` non-empty.                                                                                                              |
| AC-5 | PATCH 409 `{ code: 'stale_write' }`; then GET 200 `nestProject({ name: 'Original', version: 4 })`                                                                              | `sentToNest()` with `version: 2`; `409`, body equals `{ code: 'stale_write' }`; `getProject(ID)` ok with name `'Original'`, `version 4`.                                                       |
| AC-6 | `it.each` over 200 `nestProject`, 400 `{ code: 'validation_failed', fieldErrors: { name: ['max_length'] } }`, 409 `project_name_taken` (with `fieldErrors`), 409 `stale_write` | `status !== 500` for each; `fetchMock` called once.                                                                                                                                            |

Notes:

- The read-back replies are the mocked ones, so those assertions prove the BFF `getProject`
  adapter and session-bearer wiring, not stored state (C1; the stored effect is the api e2e test's).
- No refresh, sign-in or other NestJS call may happen: each case also asserts `fetchMock` call
  count (1 for AC-3..AC-6; 2 for AC-2 and AC-5 after the read-back).
- Session state is created and deleted only in `archipelago_bff_test` (setup fails closed on any
  other DB, R3); IDs are fixed, so reruns collide with nothing.

### AC-7 evidence

Not a spec change: `IMPLEMENTATION` stops NestJS (nothing listens on `API_BASE_URL`), runs
`pnpm db:up` and `pnpm --filter @archipelago/web test:int`, and records the exit code and the
summary line in `implementation.md`. A `grep` over `apps/web/src/**/*.int-spec.ts` for `API_BASE_URL`
or `fetch` confirms every NestJS-calling spec stubs `fetch` (the three that make no NestJS call:
`lib/db/session-repository`, `lib/db/google-flow-repository`, `auth/google/start`, R4). A manual
check is not needed.

## Open points

- The read-back asserts only that `getProject` maps the mocked GET reply and sends the stored
  Bearer; it is by design weaker than the old stored-state check (C1). Reviewers should not read it
  as proof of persistence.
- In the "F" case `fetch` is not called, so "request sent to NestJS" does not apply; the old test
  hid this because the real NestJS never saw the request either. Reason is in AC-3.
- `Promote` for `12-tests.md` (rule "web int specs mock `fetch` to NestJS", and the AC-7 evidence
  command) is owned by HUMAN_ACCEPTANCE; the story's `AGENTS.md` §6 line on `test:int` ("needs DB")
  already holds and needs no change.
