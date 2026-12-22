---
artifact_type: implementation_plan
story: US-00-35-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-16T09:19:34Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-00/US-00-35-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-35-web/context.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-35-web/spec.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-35-web/spec-review.md, version: 2 }
---

# US-00-35-web — Implementation plan

## Approach

One server-only helper, `appUrl(path)`, sits beside `parseAppOrigin` in `lib/auth/app-origin.ts`
and builds an absolute `URL` on `APP_ORIGIN`. It reads the env on every call and has no fallback
(spec AC-5, C3). Each of the three handlers swaps `new URL(path, request.url)` for
`appUrl(path)` at its single redirect site: the `redirectTo` closures of the callback and the
session clear, and the failure branch of the Google start. Paths, queries, statuses and headers
come from the code that builds them today, so they cannot change (spec AC-4). The tests build
requests on `http://localhost:3000` and stub `APP_ORIGIN` to `https://app.example.test`, then
assert the full `location` origin. This is the smallest change: one 1-line helper and three
1-line swaps, with no new file, no new layer and no header reading (spec Out of scope).

## Changes

| # | File (create / modify) | What and why | AC |
| --- | --- | --- | --- |
| 1 | `apps/web/src/lib/auth/app-origin.ts` (modify) | add `export function appUrl(path: string): URL`, which returns `new URL(path, parseAppOrigin(process.env))`. It has no `request` parameter, no fallback and no catch. `import 'server-only';` stays the first line. Add a one-line doc comment: the public origin, never the request URL (D-06-21) | AC-5, AC-1…3 |
| 2 | `apps/web/src/app/api/auth/google/callback/route.ts` (modify) | in the `redirectTo` closure, the base becomes `appUrl(path)`. The status (302), both headers, `fail`, the branches and the doc comment stay. Import `appUrl` from `@/lib/auth/app-origin` | AC-1, AC-4 |
| 3 | `apps/web/src/app/api/auth/google/start/route.ts` (modify) | only the failure branch changes, to `redirectTo(appUrl(failure))`. The success branch `redirectTo(googleUrl)` and the module `redirectTo(url: string \| URL)` stay as they are | AC-2, AC-4 |
| 4 | `apps/web/src/app/api/session/clear/route.ts` (modify) | in the `redirectTo` closure, the base becomes `appUrl(path)`. Status 307 and every branch stay | AC-3, AC-4 |

No type, constant, feature file, hook or component changes. Test files are listed in the matrix
and in Impact.

## Impact

- **Behavior that must not change:** every path and query from `googleSuccessPath`,
  `googleFailurePath`, `sessionExpiredPath`, `internalReturnPath` and the `/<locale>/…` literals;
  302 + `Cache-Control: no-store` + `Referrer-Policy: no-referrer` on both Google handlers; 307
  with no added header on the clear; `takeGoogleFlow`, `signInWithGoogle`, `establishSession`,
  `endSession`, `getAccount` and `beginGoogleFlow` called as today; the callback logs nothing
  (NFR-004).
- **`request` stays used** in all three handlers (`nextUrl`, `headers`), so no unused-parameter
  lint appears.
- **Other `APP_ORIGIN` readers:** only `withSameOrigin` (no GET handler here uses it) and
  `instrumentation.ts`. Neither is touched.
- **Existing tests, setup only (C1; record in `tests.md`, every expected value unchanged):**
  - `src/app/api/session/clear/route.int-spec.ts`: `const origin = 'http://localhost:3000'`
    becomes `process.env.APP_ORIGIN as string`, as in the callback int spec at :18.
    `afterEach` adds `vi.unstubAllEnvs()`, which the new cases need.
  - `src/app/api/auth/google/start/route.spec.ts`: `beforeEach` adds
    `vi.stubEnv('APP_ORIGIN', 'http://localhost:3000')`, the origin its `call` and `target`
    already use. An `afterEach(() => vi.unstubAllEnvs())` is added. Without the stub, the
    failure cases at :75-104 answer 500 because `parseAppOrigin` throws.
  - `src/app/api/auth/google/callback/route.int-spec.ts`: no setup change. Its request origin
    and expected origin are both `APP_ORIGIN` already, and it already calls `unstubAllEnvs`.
  - `src/lib/auth/server-only.spec.ts`: passes unchanged, because the first line of
    `app-origin.ts` stays.
- **Existing helpers are not edited:** `destination()`, `expectFailure()` (callback), `location()`
  and `call()` (clear), and `target()` and `parts()` (start) keep their bodies. The new cases get
  their own helpers (matrix), so no existing assertion is changed.

## Patterns

| § | Topic | How the plan follows it (Changes #) |
| --- | --- | --- |
| 8 | File roles | `appUrl` is a server-only helper in `lib/auth`, beside `parseAppOrigin`. That file is already its role, so no new file is needed. `lib` imports no feature. Route handlers keep importing features through `server.ts`: #1–#4 |
| 10 | Localization | Every path keeps its `/<locale>` prefix from today's builders, and only the base changes. No string is added: #2–#4 |
| 11 | BFF session | The GET handlers' session effects stay exactly as §11 describes (clear: one probe; callback: `state` check, flow cookie cleared, 302 + `no-store` + `no-referrer`, logs nothing; start: writes only the flow row). No `withSameOrigin` is added to a GET: #2–#4 |
| 12 | Tests | `server-only` stays the first line (#1). Env goes through `vi.stubEnv` / `vi.unstubAllEnvs()`. The int specs keep stubbing `fetch` and never reach NestJS. Tests sit next to the file they test |

§2 (`proxy.ts`) is not touched (spec Out of scope).

## Migration

None: no `bff` schema change.

## Decisions

| Decision | Choice | Why |
| --- | --- | --- |
| Redirect base | `appUrl(path)` on `parseAppOrigin(process.env)`, read per call | spec Components, C3, context R1/R2. The precedent is `withSameOrigin`. A started server always has a valid `APP_ORIGIN` (`instrumentation.ts:9`), so a missing value is a plain 500 and is not caught (spec Open points) |
| Next.js API | `NextResponse.redirect(url, status)` with an absolute `URL` | `apps/web/node_modules/next/dist/docs/01-app/03-api-reference/04-functions/next-response.md` §`redirect()`. No new API is used |
| Route handlers | unchanged file convention, no segment config | `apps/web/node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/route.md` |
| Libraries | none added | — |

No architectural or project-wide decision is made. `APP_ORIGIN` is existing config (context:
Needs an ADR, none).

## AC → test matrix

Constants for every differing-origin case: `PUBLIC_ORIGIN = 'https://app.example.test'`, set with
`vi.stubEnv('APP_ORIGIN', PUBLIC_ORIGIN)` in the new block's `beforeEach`, and a request origin of
`INTERNAL_ORIGIN = 'http://localhost:3000'`. No case relies on `apps/web/.env`. Each new
assertion checks the **full** origin of `location`, either by `new URL(location).origin ===
PUBLIC_ORIGIN` or by comparing the whole string, never the pathname alone.

| AC | Test level | Test file | Cases (incl. boundaries) |
| --- | --- | --- | --- |
| AC-1 | route handler (int) | `src/app/api/auth/google/callback/route.int-spec.ts` | new `describe('… on a request origin other than APP_ORIGIN (US-00-35 AC-1)')` with its own helpers: `callFrom(search)` (a `NextRequest` on `INTERNAL_ORIGIN`) and `publicDestination(response)`, which asserts `origin === PUBLIC_ORIGIN`, 302, `no-store`, `no-referrer` and returns `{pathname, params}`. Success cases: new account → `/en/welcome`; known account → `/en/dashboard`; known account from Session Expired (`locale: 'en'`, `returnTo: '/en/goals?x=1'`) → `/en/goals?x=1`. The expected paths are the ones the existing success `it.each` (:158) gives for the same input. `it.each` failures, reusing existing triggers: no flow cookie → `/en/login?google-error=failed`; `error=access_denied`; `code` missing; `state` differs by one character; api `500`; api `200` whose access token has no UUID subject (session not established); api `429` → `google-error=rate-limited` |
| AC-2 | route handler (unit) | `src/app/api/auth/google/start/route.spec.ts` | new block with `APP_ORIGIN` = `PUBLIC_ORIGIN` and the request on `INTERNAL_ORIGIN`. Flow cannot begin (`from=login&locale=en`) → `location` exactly `https://app.example.test/en/login?google-error=failed`, 302, both headers. Flow cannot begin from Session Expired (`locale=uk`, `reason=replaced`, `returnTo=/uk/goals`) → origin `PUBLIC_ORIGIN` with today's path and params. Flow begins → `location` exactly `GOOGLE_URL`. The new cases compare `location` directly, never through `target()` (it resolves against localhost and would hide a wrong origin) |
| AC-3 | route handler (int) | `src/app/api/session/clear/route.int-spec.ts` | new block with `APP_ORIGIN` = `PUBLIC_ORIGIN` and its own `callFrom(query)` on `INTERNAL_ORIGIN`. Each case asserts `location` as a whole string and status 307: no cookie → `${PUBLIC_ORIGIN}/en/login`; NestJS accepts → `${PUBLIC_ORIGIN}/uk/dashboard`; account call `500` (outage) → `${PUBLIC_ORIGIN}/en/dashboard`; `session_invalid` with `returnTo=/en/goals` → `${PUBLIC_ORIGIN}/en/session-expired?reason=replaced&returnTo=%2Fen%2Fgoals`. Each reuses the existing `seed` / `nest` triggers |
| AC-4 | route handler (int + unit) | the three specs above, existing cases | every existing case unchanged in expectation, and all pass. Setup per C1 only (Impact): the clear int spec's `origin` comes from `APP_ORIGIN`, and the start unit spec stubs `APP_ORIGIN` = `http://localhost:3000`. Includes the callback's "logs nothing (AC-6)" case |
| AC-5 | unit | `src/lib/auth/app-origin.spec.ts` | new `describe('appUrl')` with `afterEach(vi.unstubAllEnvs)`. `APP_ORIGIN` stubbed `https://app.example.test`: `appUrl('/en/login?google-error=failed')` → `origin` is that origin, `pathname` is `/en/login`, `search` is `?google-error=failed`. Reads per call: stub A, call, stub B, call → the second result is on B. `APP_ORIGIN` stubbed `''` → throws a message matching `/APP_ORIGIN/` |
| AC-1…3 | manual, deferred | `tests.md` → Deferred manual checks | spec → Deferred manual check (C2), steps 1–4. Run `next start` on :3000 with `APP_ORIGIN=https://app.example.test`, then `curl` the clear, callback and start-failure URLs. Evidence: the status line and `location` of each. This goes to the epic's verification pass (US-06-16-ops) |

## Checks

REVIEW runs these beyond the baseline (`pnpm format:check` covers the changed files):

- `pnpm --filter @archipelago/web prisma:generate`, before typecheck and test
- `pnpm turbo run lint typecheck test --filter=@archipelago/web`. Read the lint warnings on the
  seven touched files.
- `pnpm db:up`, then `pnpm --filter @archipelago/web test:int`. This must include the callback
  and clear int specs.
- `API_BASE_URL=http://localhost:3999 pnpm --filter @archipelago/web test:int` (§12)
- `node scripts/pattern-check.mjs --gate`
- Diff check: in the three route files, only the redirect base lines and the `appUrl` import
  change, and in the three existing specs, only the setup lines in Impact plus the new blocks.
