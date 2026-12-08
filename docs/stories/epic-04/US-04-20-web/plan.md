---
artifact_type: implementation_plan
story: US-04-20-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-08T12:00:00Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-04/US-04-20-web/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-20-web/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-20-web/spec.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-20-web/spec-review.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-02-api/spec.md, version: 1 }
---

## Approach

Two new files, both copies of an existing template. `lib/api/get-today.ts` is `count-goals.ts` with
another path, a three-field body check and the same `apiFailure` mapping. `app/api/weeks/today/route.ts`
is the `GET` half of `app/api/goals/route.ts` without parameters. No feature, hook, request file, UI
string or module-map row: the first page consumer (US-00-25-web) and the first client consumer
(US-04-04-web) add theirs (C1, C2). The web computes no date: values pass through unchanged
(ADR-014 → Web, ADR-017). This is the simplest route because the adapter serves the browser route
and, later, server pages from one place (AC-2, D-04-16).

## Changes

| #   | File (create / modify)                                        | What and why                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | AC                     |
| --- | ------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------- |
| 1   | `apps/web/src/lib/api/get-today.ts` (create)                  | `import 'server-only';` first. Exports `type Today = { today: string; weekStart: string; weekEnd: string }` and `getToday(): Promise<Result<Today>>`. Path const `'/api/v1/weeks/today' satisfies GetTodayData['url']` (type-only import from `@archipelago/api-client`). Flow as `count-goals.ts`: `getLiveAccessToken()` (not-ok returned as is) → GET with Bearer, `cache: 'no-store'`, `AbortSignal.timeout(API_TIMEOUT_MS)`, no query or body → non-200 via `apiFailure(response, { expected: [[401,'session_invalid'],[401,'session_expired']], fields: [] })` → 200 body accepted only when an object whose three fields are strings matching `/^\d{4}-\d{2}-\d{2}$/` (a private `toToday(body: unknown): Today \| null`, fresh object, values untouched), else `unexpectedFailure`; `catch` → `unexpectedFailure`. No clock, no log. | AC-1, AC-2, AC-3, AC-4 |
| 2   | `apps/web/src/app/api/weeks/today/route.ts` (create)          | Exports `GET(): Promise<Response>` only. `try`: `getToday()`; not ok → `bffErrorResponse(result)`; ok → `Response.json(result.data, { headers: { 'Cache-Control': 'no-store' } })`; `catch` → `bffErrorResponse(unexpectedFailure)`. No `sessionFailureResponse`, no `withSameOrigin`, no request read, no `X-Client-Ip`. Doc comment: a GET renews the access token at most, never ends the session or writes a cookie (D-03-41).                                                                                                                                                                                                                                                                                                                                                                                                           | AC-1, AC-3, AC-4       |
| 3   | `apps/web/src/lib/api/get-today.spec.ts` (create)             | Adapter unit spec (matrix).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | AC-1 to AC-4           |
| 4   | `apps/web/src/app/api/weeks/today/route.spec.ts` (create)     | Route unit spec (matrix).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | AC-1, AC-3, AC-4       |
| 5   | `apps/web/src/app/api/weeks/today/route.int-spec.ts` (create) | Route integration spec (matrix).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | AC-1, AC-3             |

Test files (3 to 5) are written by TEST_FIRST. Nothing is regenerated: `GetTodayData` and
`TodayResponseDto` exist in `packages/api-client`.

## Impact

- No existing code, contract or test changes; no existing test expectation is `update`d.
- `src/lib/auth/server-only.spec.ts` and `src/features/server-entries.spec.ts` scan files, so they
  pick up `get-today.ts` with no edit; it must start with `import 'server-only';` and sit in no
  `features/` folder.
- `docs/architecture/module-map.md`: no change (no feature added). `proxy.ts` matcher excludes `api`.
- Behavior that must not change: other BFF reads, `getLiveAccessToken` renewal, `bff.session` schema.
- Notes from spec-review: none open (PASS, no findings).

## Patterns

| §   | Topic       | How the plan follows it (Changes #)                                                                                                                              |
| --- | ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 06  | Suspense    | No page, no `use cache`; the adapter is request-time only (`cookies()` via the token), nothing to wrap: #1, #2                                                   |
| 07  | BFF errors  | Errors only through `apiFailure`, `unexpectedFailure`, `bffErrorResponse`; api body dropped; session codes pass unchanged: #1, #2                                |
| 08  | File roles  | Adapter in `lib/api` (server-only, no feature import, no calendar helper from `features/goals`: inline regex); route composes only: #1, #2                       |
| 11  | BFF session | GET: no `endSession`, no `Set-Cookie`, no `withSameOrigin`, no `sessionFailureResponse`; token from `getLiveAccessToken` only: #1, #2                            |
| 12  | Tests       | No clock in new code, specs pass fixed strings; one `vi.setSystemTime` case with real timers restored; int spec stubs `fetch`, seeds `createSession`: #3, #4, #5 |

Searched for repeats: no `today` helper in `lib/` or `features/` (`is-calendar-date.ts` in
`features/goals` is not reused, `lib` cannot import it). No class set, type outside `types.ts`
(`Today` is the adapter's own result type, as `GoalCount` in `count-goals.ts`), or logic in a page.

## Migration

None (no Prisma change, no `bff` schema change).

## Decisions

- No library or pattern introduced; no ADR needed (context: "Needs an ADR: none").
- Next.js: route handler `GET` that reads `cookies()` through the adapter runs at request time, not
  prerendered under `cacheComponents`: `apps/web/node_modules/next/dist/docs/01-app/01-getting-started/15-route-handlers.md`
  (same as `app/api/goals/route.ts`).
- Body check is a `YYYY-MM-DD` shape regex, not calendar validity (clarification C3; ADR-006 keeps
  validity with the api).
- No page helper (`requireToday`): lives in the first consumer, `features/goals` (C1).

## AC → test matrix

| AC         | Test level                  | Test file                                                                                   | Cases (incl. boundaries)                                                                                                                                                                                                                                                                                                                                  |
| ---------- | --------------------------- | ------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC-1, AC-2 | unit                        | `apps/web/src/lib/api/get-today.spec.ts`                                                    | ok body returned unchanged; request is GET `<base>/api/v1/weeks/today` with Bearer, `cache: 'no-store'`, `AbortSignal.timeout(5000)`, no body; body with extra fields returns only the three; system time set to a day other than the api's `today` (token mocked) returns the three values unchanged, real timers restored; `getToday` takes no argument |
| AC-3       | unit                        | `apps/web/src/lib/api/get-today.spec.ts`                                                    | api `401 session_invalid`, `401 session_expired` → same code; token `session_missing` / `session_expired` passed through with no fetch                                                                                                                                                                                                                    |
| AC-4       | unit                        | `apps/web/src/lib/api/get-today.spec.ts`                                                    | api `500 internal_error`, `403`, `429`, `400` without code → `unexpected`; fetch rejects / timeout, one call (no retry); non-JSON 200; JSON `null`; JSON array; missing field (each of three); number field; `2026-1-5`; `2026-01-05T00:00`; trailing space; nothing logged                                                                               |
| AC-1, AC-4 | unit                        | `apps/web/src/app/api/weeks/today/route.spec.ts`                                            | `200` body equals the three fields only, `Cache-Control: no-store`; no token or NestJS body in the response; one `fetch` to the weeks path; adapter throw → `500 { code: 'unexpected' }`; api `500` → `500 unexpected`                                                                                                                                    |
| AC-3       | unit                        | `apps/web/src/app/api/weeks/today/route.spec.ts`                                            | no cookie → `401 session_missing`, no `fetch`; row not found → `401 session_expired`; api `401` `session_invalid` and `session_expired` → `401 { code }`; no `Set-Cookie`, `deleteSessionByHash` not called                                                                                                                                               |
| AC-3, AC-1 | route handler (integration) | `apps/web/src/app/api/weeks/today/route.int-spec.ts`                                        | seeded `createSession`, `fetch` stubbed: api `401 session_expired` / `session_invalid` → `401 { code }`, `bff.session` row still present, no cookie set; no cookie → `401 session_missing`, no `fetch`; near-expiry access token → one refresh call, weeks call with the new token, row updated, `200` with the three fields, no cookie set               |
| Guards     | unit                        | `apps/web/src/lib/auth/server-only.spec.ts`, `apps/web/src/features/server-entries.spec.ts` | existing specs pass with the new file (no edit)                                                                                                                                                                                                                                                                                                           |

## Checks

- `pnpm --filter @archipelago/web prisma:generate` then `pnpm --filter @archipelago/web typecheck`, `lint`, `test`
- `pnpm --filter @archipelago/web test:int` (needs `pnpm db:up`) and `API_BASE_URL=http://localhost:3999 pnpm --filter @archipelago/web test:int`
- `pnpm --filter @archipelago/web build`; `pnpm format:check`
- `grep -rn "new Date\|Date.now" apps/web/src/lib/api/get-today.ts apps/web/src/app/api/weeks` returns nothing
