---
artifact_type: specification
story: US-04-20-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-08T11:50:49Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-04/US-04-20-web/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-20-web/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-20-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-02-api/spec.md, version: 1 }
feedback:
  - { at: 2026-12-08T11:50:11Z, from: HUMAN_SPEC_APPROVAL, comment: 'виправити F1 і F2' }
---

# US-04-20-web — Read today through the BFF

## Summary

The web gets "today" and the current week only from the api. One server-only adapter
`lib/api/get-today.ts` calls `GET /api/v1/weeks/today` (US-04-02-api); one same-origin BFF `GET`
route `/api/weeks/today` serves it to the browser. Server pages will call the same adapter. No UI,
no date from a clock, no date arithmetic in the web (ADR-014 → Web, ADR-017, D-04-08, D-04-16).

## Acceptance criteria

- **AC-1** Given a signed-in user, when the browser sends `GET /api/weeks/today`, then `200` returns
  exactly `{ today, weekStart, weekEnd }` (`YYYY-MM-DD`), the values the api returned unchanged,
  whatever the server clock's date; the web computes no date from a clock (the token-expiry check
  inside `getLiveAccessToken` is not part of the answer). _(US-04-02-api AC-1, CON-AC-06, BR-013, D-04-08,
  D-04-14, ADR-014 → Web, C3)_
- **AC-2** Given a server page that needs today, when it calls `getToday()` from `lib/api`, then it
  gets the same `Result<Today>` the route answers from, with no browser request. The adapter is
  exported for server callers; page helpers (`requireToday`) belong to the consuming stories.
  _(D-04-16, C1)_
- **AC-3** Given no session cookie, when the route is called, then `401 { code: 'session_missing' }`;
  given a session row that ended, `401 { code: 'session_expired' }`; given an api `401`, `401` with
  the api's `session_invalid` or `session_expired` code unchanged. In each case the `bff.session` row is kept and no `Set-Cookie` is written. A renewal of the
  access token stays allowed. _(NFR-002, D-03-41)_
- **AC-4** Given any outcome, then the browser never reaches NestJS and no token is in a response;
  an api `500`, any other status, a timeout, an unreadable body or a body whose three fields are
  not each `YYYY-MM-DD` shaped answers `500 { code: 'unexpected' }` with no NestJS body; every `200`
  carries `Cache-Control: no-store`, and the adapter's `fetch` uses `cache: 'no-store'`. _(AGENTS.md
  §3.3, §3.5; ADR-008; NFR-001, NFR-002; C3)_

## Out of scope

- Any page, component, string, en/uk key, `requireToday` helper, new feature or module-map row (C1);
  first page consumer: US-00-25-web in `features/goals`.
- A browser request (`requests/`), query key or TanStack hook (C2): first client consumer is
  US-04-04-web.
- `GET /weeks/of` and the week of a given date (US-04-13-web). Calendar validity of the dates (api).
- Sending `X-Client-Ip` (endpoint not rate-limited), `withSameOrigin` (GET only), a shared
  validation vector set (US-04-02-api C3), regenerating `packages/api-client` (types exist).
- Quotes met by design, nothing to build: BR-018 and its D22 sentence (timezone choice is the
  api's), CON-AC-07 (future-date rejection is the Create story's), ADR-006 (dates stay strings),
  ADR-011 (no Workspace field is sent), D-04-17 (api `500` becomes `unexpected`), design README
  "today" (consumed by the DatePicker story).

## Design — web

### Route

| Item          | Value                                                                                                                                                                                                                          |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| File          | `apps/web/src/app/api/weeks/today/route.ts`, exports `GET()` only; not under `[locale]`; `proxy.ts` matcher excludes `api`                                                                                                     |
| Next.js doc   | `node_modules/next/dist/docs/01-app/01-getting-started/15-route-handlers.md`: it reads `cookies()` through the adapter, so it runs at request time and is not prerendered under `cacheComponents` (`next.config.ts`)           |
| Handler       | `try`: `getToday()` → not ok → `bffErrorResponse(result)`; ok → `Response.json(result.data, { headers: { 'Cache-Control': 'no-store' } })`; `catch` → `bffErrorResponse(unexpectedFailure)` (pattern 07, `goals/route.ts` GET) |
| Not used      | `sessionFailureResponse` (a GET never ends the session or writes a cookie), `withSameOrigin`, `X-Client-Ip`, request params (none read, none forwarded)                                                                        |
| Redirects, UI | none                                                                                                                                                                                                                           |
| Test files    | `route.spec.ts`, `route.int-spec.ts` next to the route (pattern 12)                                                                                                                                                            |

### Components (file roles, pattern 08)

| File                               | Role                                                                                          |
| ---------------------------------- | --------------------------------------------------------------------------------------------- |
| `src/lib/api/get-today.ts`         | Server-only adapter; no `features/` file, no component, no hook, no `components/ui` primitive |
| `src/app/api/weeks/today/route.ts` | Composition only: calls the adapter, maps the result                                          |

### Adapter `lib/api/get-today.ts`

- Starts with `import 'server-only';`; type-only import `GetTodayData` from `@archipelago/api-client`;
  template `lib/api/count-goals.ts`.
- Signature: `getToday(): Promise<Result<Today>>`, with `type Today = { today: string; weekStart:
string; weekEnd: string }` exported from the file. Never throws, never retries, never logs.
- Path constant `'/api/v1/weeks/today' satisfies GetTodayData['url']`; URL from
  `parseApiBaseUrl(process.env)`.
- Token only from `getLiveAccessToken()`; a not-ok token result is returned as is
  (`session_missing`, `session_expired`, or `unexpected`).
- `fetch` GET with `Authorization: Bearer`, `cache: 'no-store'`,
  `signal: AbortSignal.timeout(API_TIMEOUT_MS)`; no query, no body, no Workspace id (ADR-011).
- Non-`200` → `apiFailure(response, { expected: [[401,'session_invalid'],[401,'session_expired']], fields: [] })`
  (so a `500 internal_error` or unknown status becomes `unexpected`, the api body is dropped).
- `200` body accepted only if an object whose `today`, `weekStart`, `weekEnd` are strings each
  matching `/^\d{4}-\d{2}-\d{2}$/` (C3); returned as a fresh object with those three fields only,
  values untouched. Anything else, or any thrown error → `unexpectedFailure`.

### Form

None.

### UI states

None: no page. Response states are the BFF contract below.

### Design

None: no mockup, no token, no class. The DatePicker's use of today is drawn in
`docs/design/mockups/foundations/index.html` → Date picker and is built by US-00-25-web.

### Strings

None. Error codes are existing `errors.<code>` keys (pattern 07).

### BFF and data

| Case                                                     | Browser gets                                                   |
| -------------------------------------------------------- | -------------------------------------------------------------- |
| api `200` with valid shape                               | `200 { today, weekStart, weekEnd }`, `Cache-Control: no-store` |
| no session cookie                                        | `401 { code: 'session_missing' }`                              |
| cookie without a valid row (ended)                       | `401 { code: 'session_expired' }`                              |
| api `401 session_invalid` / `session_expired`            | `401 { code }` of the same name                                |
| api `500 internal_error`, other status, timeout, abort   | `500 { code: 'unexpected' }`                                   |
| `200` with a missing, non-string or malformed date field | `500 { code: 'unexpected' }`                                   |

- Session effects: none. No `endSession`, no `Set-Cookie`, no write to `bff.session` except the
  existing access-token renewal inside `getLiveAccessToken` (pattern 11).
- Client reaction to `session_*` (`useSessionClearRedirect`) belongs to the first client consumer.
- Module map: no change (no feature added, C1).

### Accessibility

Not applicable: no UI.

## Tests (for the AC → test matrix)

| AC             | Level and file                                                                                                                                                                                                                                                                                             |
| -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC-1, AC-2     | Unit `lib/api/get-today.spec.ts` (`fetch` stubbed): ok body returned unchanged; request URL, method, Bearer, `cache: 'no-store'`, signal; only three fields returned when the body carries extras                                                                                                          |
| AC-3           | Unit adapter: api `401 session_invalid` and `session_expired`; token `absent` / `ended` (no fetch). Unit `route.spec.ts`: each code → `401 { code }`. Int `route.int-spec.ts`: seeded session via `createSession`, `fetch` stubbed; `bff.session` row still present, no `Set-Cookie`, renewal path allowed |
| AC-4           | Unit adapter: `500 internal_error`, `403`, rejected fetch / timeout, non-JSON, `null`, missing field, number field, `2026-1-5`, `2026-01-05T00:00` → `unexpected`. Unit route: `200` has `Cache-Control: no-store`, body has only the three fields; adapter throw → `500 unexpected`                       |
| Guards         | `src/lib/auth/server-only.spec.ts` and `src/features/server-entries.spec.ts` pass with the new file                                                                                                                                                                                                        |
| Time (pat. 12) | No clock in the new code, so specs pass fixed strings. AC-1 clock independence: one adapter case (token mocked) sets `vi.setSystemTime` to a day other than the api's `today` and asserts the three values come back unchanged; real timers restored after it                                              |

## Open points

- US-00-25-web wires its Goal pages with its own `requireToday(locale)` in `features/goals`
  (`cache(getToday)` + `redirectIfSessionEnded`); when Contributions needs it too, it moves to
  shared code (C1).
- Route path `/api/weeks/today` mirrors the api resource; consumers import no path from this story
  except the first client consumer's `requests/` file.

## Feedback addressed

| Item (HUMAN_SPEC_APPROVAL, "виправити F1 і F2") | Change                                                                                                                                                                          |
| ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1 (spec-review v1)                             | AC-1 now says "computes no date from a clock", whatever the server clock's date; Summary aligned. Tests → Time row adds one adapter case with `vi.setSystemTime` on another day |
| F2 (spec-review v1)                             | AC-3 drops "respectively": api `401` → the api's `session_invalid` or `session_expired` code unchanged, as the BFF-and-data table states                                        |
