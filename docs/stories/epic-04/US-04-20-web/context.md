---
artifact_type: context
story: US-04-20-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-08T11:41:40Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-04/US-04-20-web/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: apps/web/AGENTS.md, commit: 6713c3d23d6b }
  - { path: apps/web/docs/web-patterns.md, commit: 8bf84095236b }
  - { path: docs/architecture/module-map.md, commit: 029257e94af5 }
  - { path: apps/web/docs/patterns/06-suspense.md, commit: 03e7e57b7fca }
  - { path: apps/web/docs/patterns/07-bff-errors.md, commit: 03e7e57b7fca }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: 49ffe2672608 }
  - { path: apps/web/docs/patterns/11-bff-session.md, commit: 949331ff96fb }
  - { path: apps/web/docs/patterns/12-tests.md, commit: 1b09685ddeec }
---

# US-04-20-web — Context

## Story in one line

The web gets "today" and the current week (Monday–Sunday) only from the api (`GET /api/v1/weeks/today`, US-04-02-api): a server-only `lib/api` adapter, used both by a same-origin BFF `GET` route for the browser and by server-rendered pages, so no page, picker or default range ever reads the browser or Node clock (ADR-014 → Web, D-04-08, D-04-16). No UI.

## Sources

### docs/product/archipelago-business-requirements.md

#### BR-013

> - **Rule:** Not in the future; defaults to Today in the timezone of the current week (the profile timezone, except after a timezone change, which applies from the next week — BR-018); "not in the future" is judged by the same Today; week membership uses that week's fixed timezone.

#### BR-018

> - **Rule:** Week = [Monday 00:00, next Monday 00:00) in the week's snapshotted IANA timezone; profile timezone change applies from the next calendar week and never re-buckets history. Week ID = local Monday date.

#### BR-018 (D22)

> - **Rule (cont., D22):** A week's timezone is fixed when the week starts (its Monday 00:00). Until then a future week follows the profile timezone, also when a plan for it is already confirmed; the plan stays attached to the same Monday date. A week without any record has the timezone that was in effect when it started.

#### NFR-001

> - **Requirement:** The browser only ever holds an opaque HttpOnly Secure session cookie (plus a short-lived HttpOnly cookie during the Google flow); access/refresh tokens, Google codes and ID tokens never reach client code, storage or responses.

#### NFR-002

> - **Requirement:** Every read and write is authorized server-side against the user's Workspace; guessing IDs grants nothing; UI visibility is not authorization.

### docs/epics/EPIC-04_Contributions_Management.md

#### §4 item 1

> 1. The default Create date is **Today** in the timezone of the current week (the profile timezone, except after a timezone change, which applies from the next week — BR-018); ADR-014.

#### CON-AC-06

> - **CON-AC-06:** Default Date is Today in the timezone of the current week (§4, BRD BR-013).

#### CON-AC-07

> - **CON-AC-07:** Future dates are rejected with inline validation.

#### §11 — authority

> - NestJS API is the authority for validation, authorization, lifecycle, and finalization rules; Next.js is a thin BFF.

### docs/adr/ADR-014-weeks-module.md

#### Decision — Timezone per week, "Today"

> - "Today" for a Workspace is the current instant (`Clock`) in the timezone of the week that contains it.

#### Decision — Web

> The browser and the BFF never compute week boundaries or "today". They send local dates (`YYYY-MM-DD`) and receive the week and its status from the API read models.

### docs/adr/ADR-006-date-time-handling.md

#### Decision — calendar dates

> - **Calendar dates** (a day, e.g. a week's local Monday): PostgreSQL `date`, a `YYYY-MM-DD` string in code and on the wire, never a `Date`. When the day depends on a timezone, the IANA timezone name (e.g. `Europe/Kyiv`) is stored next to it.

### docs/adr/ADR-017-date-library.md

#### Decision — apps/web

> - **`apps/web`** does not get the dependency. It never computes a week boundary or "today" (ADR-014) and formats dates for display with the built-in `Intl` through the i18n layer.

### docs/adr/ADR-020-locale-aware-formatting.md

#### Decision — what the web does not do

> - **What the web still does not do.** It computes no week boundary, no "today" and no Overdue state: those come from the api (ADR-014). Formatting is display only.

### docs/adr/ADR-008-api-error-format.md

#### Decision — body

> No `message`, no translated text, no stack trace, no internal detail. The HTTP status keeps its meaning.

#### Decision — 401 split

> `apps/web` maps `ApiError` to `BffError` in `lib/api` and keys on `code`: only `session_invalid` means "session ended" (web-patterns §7: clear client state, redirect to login); `invalid_credentials` reaches the sign-in form as a form-level error.

#### Decision — session_expired

> _2026-11-15, D-01-24 (US-01-04-api): `session_expired` (lifetime limit reached) also means "session ended"._

### docs/adr/ADR-011-workspace-scoping.md

#### Decision — Resolution

> - **Resolution.** The `workspaces` module publishes one application contract that returns the caller's Workspace for a `userId` inside the caller's transaction. A use case takes `principal.userId` (`@CurrentPrincipal()`, api-patterns §8), resolves the Workspace through that contract, and passes `workspaceId` on. No endpoint accepts a Workspace ID from the URL, query or body.

### docs/stories/epic-04/decisions.md

#### D-04-08

> - **Decision:** The rest of ADR-014 — week rows, the finalized state, the shared lock that every Contribution mutation takes, the week of a local date — is the first api story (US-04-01-api), with no HTTP endpoint. The web never computes "today" or a week (ADR-014 → Web, ADR-017), so an api read returns today, the current week and the week of a given date (US-04-02-api); the Add dialog, the DatePicker limit, the default range line, the Goal Details link and the cross-week status line use it.

#### D-04-14

> - **Decision:** BR-013 vs ADR-014 is settled by wording only: "Today" (the default Create date and the limit of "not in the future") and the current week are the date and the week in the timezone of the current week, as ADR-014 and the delivered US-03-11-api already do. It differs from the profile timezone only between a timezone change and the end of that week (BR-018). No behaviour, story scope, AC or risk changes; the stories already say so (US-04-02-api AC-1, US-04-04-api AC-3).

#### D-04-16

> - **Decision:** The shared `DatePicker` marks today and opens an empty date on today's month only from the api's today (D-04-08), never the browser clock, including in Create Goal and Edit Goal. The BFF read of today is its own web story, US-04-20-web (`depends_on: US-04-02-api`); the Goal pages and every later Contributions story read today through that route and its server adapter. Backlog order: US-04-01-api, US-04-02-api, US-04-20-web, then US-00-25-web. US-00-25-web depends on US-04-20-web (a web story, by the owner's decision), not on US-04-02-api: its clarification's pending "Story changes" apply `depends_on: US-04-20-web` in place of the `US-04-02-api` listed there, and its spec only wires the Goal pages to that read (the "BFF read of today" item of its Spec checklist is US-04-20-web's).

#### D-04-17

> a Workspace with no entry remains an invariant breach (`500`, as `today`).

### docs/design/README.md

#### Foundations → Dates — today

> Options of the one component: the first and last day that can be chosen ("today" is the date the server gives, in the timezone of the current week — BRD BR-013 — never the browser clock);

## Existing code

| What                               | Where                                                                                                                                                       | Use                                                                                                                                                                                                                                                                                                                     |
| ---------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Dependency contract                | `docs/stories/epic-04/US-04-02-api/spec.md` (APPROVED, delivered in 029257e)                                                                                | `GET /api/v1/weeks/today`, `operationId: getToday`, no params, bearer; `200 { today, weekStart, weekEnd }` (`YYYY-MM-DD`); `401 session_expired`/`session_invalid`; `500 internal_error` (no timezone entry); `Cache-Control: no-store`. `GET /weeks/of` is out of this story's scope. No vector set (US-04-02-api C3). |
| Generated types                    | `packages/api-client/src/generated/types.gen.ts`: `GetTodayData` (`url: '/api/v1/weeks/today'`), `TodayResponseDto`, `GetTodayErrors` (401 only)            | already generated; no regeneration; type-only import                                                                                                                                                                                                                                                                    |
| Authenticated GET adapter template | `apps/web/src/lib/api/count-goals.ts`, `get-account.ts`                                                                                                     | `getLiveAccessToken()` → `fetch` with Bearer, `cache: 'no-store'`, `AbortSignal.timeout(API_TIMEOUT_MS)`; path `satisfies <Op>Data['url']`; non-200 → `apiFailure(response, { expected: [[401,'session_invalid'],[401,'session_expired']], fields: [] })`; 200 shape-checked; never throws                              |
| Mapper                             | `apps/web/src/lib/api/errors.ts`: `apiFailure`, `bffErrorResponse`, `unexpectedFailure`, `sessionMissingFailure`, `sessionExpiredFailure`, `isSessionEnded` | reuse; `Result<T>` in `lib/api/types.ts`                                                                                                                                                                                                                                                                                |
| BFF GET handler template           | `apps/web/src/app/api/goals/route.ts` (`GET`)                                                                                                               | `try` → adapter → `bffErrorResponse(result)` on failure (never `sessionFailureResponse`), `200` with `Cache-Control: no-store`; `catch` → `bffErrorResponse(unexpectedFailure)`                                                                                                                                         |
| Route tests template               | `apps/web/src/app/api/goals/route.spec.ts`, `route.int-spec.ts`                                                                                             | unit with mocked session repo and `fetch`; int spec seeds `createSession`, stubs `fetch`, asserts the `bff.session` row and cookies                                                                                                                                                                                     |
| Server-page cached read template   | `features/auth/utils/require-account.ts`, `features/goals/utils/require-goal.ts`                                                                            | `cache(adapter)` + `redirectIfSessionEnded(locale, code)` from `@/features/auth`; `null` on other failures                                                                                                                                                                                                              |
| Guards                             | `src/lib/auth/server-only.spec.ts` (every `lib/api` file starts with `import 'server-only';`), `src/features/server-entries.spec.ts`                        | the new adapter must pass both                                                                                                                                                                                                                                                                                          |
| Session codes                      | `src/lib/utils/session-ended.ts`                                                                                                                            | `SESSION_ENDED_CODES`, `SESSION_MISSING_CODE`                                                                                                                                                                                                                                                                           |
| Calendar-date check                | `features/goals/utils/is-calendar-date.ts`                                                                                                                  | exists, but `lib` never imports a feature (pattern 08); see Q3                                                                                                                                                                                                                                                          |

## Answered by the repository

| #   | Question                                                                        | Answer                                                                                                                                                                                                                | Source                                                                                                                                                  |
| --- | ------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| R1  | Does the web compute any part of the answer?                                    | No: the adapter passes `today`, `weekStart`, `weekEnd` through from the api; no clock read, no date arithmetic, no date library                                                                                       | ADR-014 → Web, ADR-017, ADR-020, D-04-08                                                                                                                |
| R2  | Answer to the browser on a missing or ended session?                            | `401 { code: session_missing \| session_expired \| session_invalid }` via `bffErrorResponse`; a GET may renew the access token but never ends the session or writes a cookie                                          | pattern 07 (BFF `GET` read bullet, D-03-41), pattern 11 (GET handlers change no session state)                                                          |
| R3  | NestJS `500 internal_error`, an unexpected 4xx, a timeout or an unreadable 200? | BFF `500 { code: 'unexpected' }`; no NestJS body, no detail                                                                                                                                                           | ADR-008, pattern 07, `apiFailure`                                                                                                                       |
| R4  | Private caching?                                                                | `200` carries `Cache-Control: no-store`; adapter fetch uses `cache: 'no-store'`; server pages use React `cache` (per request render), never `use cache`                                                               | AC-4, `goals/route.ts`, pattern 11                                                                                                                      |
| R5  | Is the GET route prerendered under Cache Components?                            | No: it reads `cookies()` (through `getLiveAccessToken`), which stops prerendering; it runs at request time                                                                                                            | `apps/web/node_modules/next/dist/docs/01-app/01-getting-started/15-route-handlers.md` → With Cache Components; `next.config.ts` `cacheComponents: true` |
| R6  | `withSameOrigin`?                                                               | Not for a GET (only POST/PUT/PATCH/DELETE)                                                                                                                                                                            | pattern 11                                                                                                                                              |
| R7  | `X-Client-Ip`?                                                                  | Not sent: the endpoint is not rate-limited                                                                                                                                                                            | pattern 07, pattern 11                                                                                                                                  |
| R8  | Does `proxy.ts` see the route?                                                  | No: its matcher excludes `api`; topic 02 not needed                                                                                                                                                                   | `src/proxy.ts` matcher                                                                                                                                  |
| R9  | Workspace in the request?                                                       | None: the api resolves it from the session principal; the BFF sends only the Bearer token                                                                                                                             | ADR-011 Resolution, NFR-002                                                                                                                             |
| R10 | Test levels                                                                     | Adapter unit spec (`fetch` stubbed); route unit spec; route `*.int-spec.ts` against the BFF test DB for AC-3 (session row kept, no `Set-Cookie`, renewal still allowed) — session lifecycle needs an integration test | AGENTS.md §6, pattern 12                                                                                                                                |
| R11 | en/uk strings?                                                                  | None: no UI; error codes are existing keys (`errors.unexpected`, session codes)                                                                                                                                       | story "UI: none", pattern 07                                                                                                                            |
| R12 | Week of a given date?                                                           | Out of scope; US-04-13-web reads it                                                                                                                                                                                   | story Notes                                                                                                                                             |

## Questions for the human

### Q1 [scope] — blocking

- **Question:** AC-2 names server pages (Create/Edit Goal, Contributions) that this story does not touch. What does this story deliver for AC-2, and where does the page-side read (React `cache` + `redirectIfSessionEnded`) live? Constraint: `lib` cannot import `@/features/auth` (pattern 08), and the module map has no web feature for weeks.
  - **a)** Only `lib/api/get-today.ts` (the one server-only adapter) and the route; AC-2 is proven by the adapter's unit spec and by the route calling that same adapter. The first page consumer (US-00-25-web, `features/goals`) adds its `requireToday(locale)` helper; it moves to shared code when a second feature (Contributions) needs it.
  - **b)** Also a page helper now, in a new feature (e.g. `features/weeks` with `server.ts`), and a module-map row.
- **Why it matters:** the AC → test matrix for AC-2, whether a new feature and module-map row appear, and what US-00-25-web's spec wires.
- **Recommended:** **a)** — apps/web AGENTS.md: shared code only after a second feature needs it; D-04-16 says the Goal pages "read today through that route and its server adapter", which a) gives; no speculative layer.

### Q2 [bff] — non-blocking

- **Question:** Does this story add a browser request (`requests/get-today.ts`) or a TanStack hook for the route, or only the route?
- **Why it matters:** files in a `features/` folder with no consumer yet.
- **Recommended:** only the route; the first client consumer (Add dialog, US-04-04-web) adds its request and query key in its feature (pattern 08 `requests/`, story Notes).

### Q3 [bff] — non-blocking

- **Question:** How strictly does the adapter check the `200` body: three strings, or three strict `YYYY-MM-DD` dates?
- **Why it matters:** a strict check needs a calendar-date helper in `lib`; the existing one is in `features/goals` and `lib` cannot import it.
- **Recommended:** a `YYYY-MM-DD` pattern check (`/^\d{4}-\d{2}-\d{2}$/`) in the adapter, enough to refuse a malformed answer as `unexpected`; full calendar validity stays the api's (ADR-006, pattern 07 "shape-checked").

## Needs an ADR

None.

## Drift

`PRD §7 CT-02` ("today or earlier in the profile timezone") vs `BR-013` (v1.7) and D-04-14: the BRD wins — "today" is the date in the timezone of the current week.

## Mockups (web)

None: the story has no UI. The DatePicker's use of today is drawn in `docs/design/mockups/foundations/index.html` → Date picker, built by US-00-25-web.
