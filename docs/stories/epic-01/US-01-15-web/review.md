---
artifact_type: review
story: US-01-15-web
layer: web
version: 2
status: APPROVED
verdict: PASS
updated_at: 2026-11-15T19:04:27Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-01/US-01-15-web/story.md, version: 3 }
  - { path: docs/stories/epic-01/US-01-15-web/spec.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-15-web/plan.md, version: 1 }
  - { path: docs/stories/epic-01/US-01-15-web/tests.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-15-web/implementation.md, version: 3 }
  - { path: docs/stories/epic-01/US-01-04-api/spec.md, version: 1 }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/web/AGENTS.md, commit: e417318873ab }
  - { path: apps/web/docs/web-patterns.md, commit: 67528c7c4569 }
---

# US-01-15-web — Review

Diff: `git diff 67528c7` plus untracked files. `README.md` is an unrelated change and was ignored.
Paths below are relative to `apps/web/src` unless they say otherwise. This is a full re-review of
the current tree after implementation v3.

## Verdict

PASS — every check passes (turbo run with `--force`, no cache), every AC has a passing test, all 16
test hashes match `tests.md` v2, and the v1 blocking finding F1 is resolved with no new blocking
findings.

## Checks

| Command                                                                                            | Exit | Result                                                                                                                                                                                       |
| -------------------------------------------------------------------------------------------------- | ---- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm db:up`                                                                                       | 0    | postgres and mailpit healthy                                                                                                                                                                 |
| `pnpm --filter @archipelago/api prisma:generate`                                                   | 0    | Client generated                                                                                                                                                                             |
| `pnpm --filter @archipelago/web prisma:generate`                                                   | 0    | Client generated (plan Checks 1)                                                                                                                                                             |
| `pnpm turbo run lint typecheck test build --force`                                                 | 0    | 12/12 tasks, all executed (no cache). Lint 0 warnings / 0 errors; typecheck clean; web 76 files / 815 tests; api 32 files / 399 tests; web build 17/17 static pages (dashboard prerender OK) |
| `pnpm --filter @archipelago/web test:int`                                                          | 0    | 4 files, 97 tests; database not reset (plan Checks 2)                                                                                                                                        |
| `pnpm --filter @archipelago/api test:e2e`                                                          | —    | Not run: web story, api unchanged                                                                                                                                                            |
| Migration SQL review (plan Checks 4, AGENTS.md §7)                                                 | —    | `20261115185149_session_access_token_expires_at/migration.sql` is only `ALTER TABLE "session" ADD COLUMN "access_token_expires_at" TIMESTAMPTZ(3);`: additive, nullable, no data change      |
| `grep -rn 'updateSessionCredentials\|replaceSessionCredentials' src` (Checks 5)                    | 1    | No matches                                                                                                                                                                                   |
| `'use client'` files importing `@/features/auth`, `@/lib/api`, `@/lib/auth`, `@/lib/db` (Checks 6) | —    | None                                                                                                                                                                                         |
| New `console` / logger calls in the diff (Checks 7)                                                | —    | None                                                                                                                                                                                         |
| `shasum -a 256 -c` of the 16 test files vs `tests.md` v2                                           | 0    | All 16 OK                                                                                                                                                                                    |

## AC coverage

Every listed test file runs and passes in the runs above.

| AC                                                   | Test                                                                                                                                                                                                                                             | Passing |
| ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------- |
| AC-1 renew when < 30 s / null, new token used        | `lib/auth/renewal.spec.ts` (30 000 / 29 999 boundaries), `lib/api/live-access-token.spec.ts`, `lib/api/get-account.spec.ts`, `lib/api/refresh-session.spec.ts`, `app/api/session/clear/route.int-spec.ts`, `lib/auth/session.int-spec.ts`        | yes     |
| AC-2 `401` ends the session, no second refresh       | `lib/api/refresh-session.spec.ts`, `lib/api/get-account.spec.ts`, `lib/api/session-failure-response.spec.ts`, `app/api/session/clear/route.int-spec.ts` ("does not refresh a second time …")                                                     | yes     |
| AC-3 outage / timeout ends nothing                   | `lib/api/refresh-session.spec.ts`, `get-account.spec.ts`, `sign-in.spec.ts` (`AbortSignal.timeout(5000)`), `live-access-token.spec.ts` (rejected renewal → `unexpected`), `require-account.spec.ts`, clear-route int spec, `session.int-spec.ts` | yes     |
| AC-4 page → Session Expired with reason + `returnTo` | `lib/auth/session.spec.ts` (lookup states), `session-expired-path.spec.ts`, `internal-return-path.spec.ts`, `require-account.spec.ts`, `redirect-by-session.spec.ts`, clear-route int spec                                                       | yes     |
| AC-5 route handler `401 { code }` + client redirect  | `lib/api/session-failure-response.spec.ts`, `features/auth/hooks/use-session-ended-redirect.spec.tsx`, `live-access-token.spec.ts`                                                                                                               | yes     |
| AC-6 one renewal under concurrency                   | `lib/auth/session.int-spec.ts` (two concurrent renewals; row deleted or ended before the locked re-read), `lib/db/session-repository.int-spec.ts` (lock under `search_path = public`, wait order)                                                | yes     |
| AC-7 cookie `Max-Age` = cap + 7 d, expiry stored     | `lib/auth/session.spec.ts`, `lib/auth/session.int-spec.ts` (seven columns, nullable), `app/api/auth/sign-in/route.int-spec.ts`, `refresh-session.spec.ts`                                                                                        | yes     |

## Findings

v1 findings first, then new ones.

| #   | Severity | Part        | File:line                                                 | Finding                                                                                                                                                                                                                                                                                                                                                              | Fix                                                                                |
| --- | -------- | ----------- | --------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| F1  | blocking | Readability | `features/auth/types.ts:16`                               | **resolved.** `SessionEndedCode = (typeof SESSION_ENDED_CODES)[number]` now lives in the feature's `types.ts` (type-only import from `@/lib/utils/session-ended`). `utils/session-expired-path.ts` imports it from `../types`, and the local literal union is gone.                                                                                                  | None.                                                                              |
| F2  | low      | Contract    | `lib/api/refresh-session.ts:10-19`                        | **resolved.** `RefreshBody` is now `Pick<RefreshSessionResponse, …>` from the generated client, and the field list is typed `(keyof RefreshBody)[]`, so a renamed contract field fails typecheck. It checks three fields, not four, and `implementation.md` v3 records this as a deviation from plan row 13 with a reason (a refresh never uses `sessionExpiresAt`). | None.                                                                              |
| F3  | low      | Correctness | `lib/api/live-access-token.ts:25-29`                      | **resolved.** `getSessionCredentials(now)` now gets `now`, so row validity and renewal use the same clock. `new Date()` is still read after the cookie read, which keeps the dashboard prerender working (the build confirms it).                                                                                                                                    | None.                                                                              |
| F4  | info     | Security    | `features/auth/utils/redirect-by-session.ts:18-22`        | Unchanged from v1. A browser-sent `x-return-to` can reach `requireAccount` on paths the proxy matcher skips (paths with a dot). This is not an open redirect, because the clear route re-validates the value with `internalReturnPath`.                                                                                                                              | None.                                                                              |
| F5  | info     | Readability | `lib/auth/session.ts:31`, `lib/api/refresh-session.ts:10` | `RowLookup` and `RefreshBody` are file-private types in `lib` files. web-patterns §8 binds feature folders only, and `lib/db/session-repository.ts` already keeps `SessionRow` next to its code. Both types are module-internal and used once, so this is not a §8 violation.                                                                                        | None. Optional: move `RowLookup` to `lib/auth/types.ts` if it gains a second user. |

Security review: no new findings. The v1 conclusions still hold for the current tree:

- Tokens stay in `bff.session`. The client hook sees only `{ code }`.
- The lock SQL uses the constant `Prisma.raw` `"bff"."session"` with the hash as a bound parameter,
  and only the `bff` schema is touched.
- Cookie attributes are unchanged (`__Host-`). Only the `Max-Age` grace is added.
- Row and cookie are deleted only in route handlers (`endSession` in the clear route and in
  `sessionFailureResponse`). A render writes the row only (spec Open point, approved at
  HUMAN_SPEC_APPROVAL).
- The clear route GET ends only sessions that are already ended. It never ends one on an outage or
  because of a query flag.
- No logging was added.
- `server-only` is the first statement of every new `lib/auth`, `lib/api` and `lib/db` file.
  `lib/utils/session-ended.ts`, `internal-return-path.ts` and `session-expired-path.ts` are
  directive-free, as the spec says, because the client hook uses them.

Framework: unchanged since v1. `proxy.md` "Setting Headers", `headers.md`, `redirect.md` and
`next-response.md` exist under `node_modules/next/dist/docs/01-app/03-api-reference/`. Async
`headers()` is used, so not the deprecated synchronous access.

Scope: the v3 changes touch only the four files `implementation.md` names, all of them inside
`apps/web`. The earlier `prettier --write` slip did not leave stray changes. `git status` shows
only story files plus the excluded `README.md` and the workflow files.

## Promote

Unchanged from v1. Apply these at HUMAN_ACCEPTANCE. They implement the spec's "Promote at
HUMAN_ACCEPTANCE" list. All targets are `apps/web/docs/web-patterns.md`.

- **P1** — §2, "Rules" list, after the bullet "Proxy checks only that the opaque session cookie
  **exists**. …": insert
  `- On a page it passes through, the proxy forwards the request header \`x-return-to\` (\`RETURN_TO_HEADER\` in \`features/auth/constants.ts\`) = \`pathname + search\` via \`NextResponse.next({ request: { headers } })\`, always overwriting a browser-sent value and never echoing it to the client. A present cookie may belong to an ended session; the BFF, not the proxy, tells them apart. (US-01-15-web)`
- **P2** — §7, the "Only `code: 'session_invalid'` or `code: 'session_expired'` means …" bullet:
  replace `clear client state and redirect to login (D-01-24)` with
  `clear client state and redirect to \`/<locale>/session-expired?reason=expired|replaced&returnTo=<internal path>\` (D-01-24, D-01-25); the BFF-only \`session_missing\` (the request carried no session cookie) redirects to \`/<locale>/login\`. Client code reacts with \`useSessionEndedRedirect()\` (\`features/auth/hooks\`, a full-page \`location.replace\`)`.
- **P3** — §7, the "Authenticated adapters (US-00-04-web, …)" bullet: replace it with
  `- Authenticated adapters (US-00-04-web, US-01-15-web): the access token comes only from \`getLiveAccessToken()\` (\`lib/api/live-access-token.ts\`), the one renewal entry point. \`absent\` (no cookie) → \`401 session_missing\`; \`ended\` (cookie without a valid row) → \`401 session_expired\`; both without calling NestJS. Fewer than 30 s left (or unknown expiry) → one \`POST /api/v1/auth/refresh\` under the row lock; a thrown storage error → \`unexpected\`. The call then sends \`Authorization: Bearer <accessToken>\` with \`cache: 'no-store'\`, and \`X-Client-Ip\` only for rate-limited endpoints (D-01-16). Every \`fetch\` to NestJS passes \`signal: AbortSignal.timeout(API_TIMEOUT_MS)\` (5 000 ms, \`lib/api/config.ts\`, D-01-25); an abort is \`unexpected\`, never a session end. A 200 body is shape-checked against the generated type, and only the fields the UI needs are returned. A protected route handler answers a failure with \`sessionFailureResponse(failure)\`, which runs \`endSession()\` first for \`session_invalid\`, \`session_expired\` and \`session_missing\`.`
- **P4** — §7, new bullet after P3: insert
  `- No \`'use client'\` file imports \`@/features/auth\`: its \`index.ts\` re-exports server-only modules. Client code inside the feature imports hooks and utils by direct path; shared session codes live in the directive-free \`lib/utils/session-ended.ts\`. (US-01-15-web)`
- **P5** — §11, first bullet: replace
  `\`getSessionCredentials\`, \`replaceSessionCredentials\`, \`endSession\`, \`requireSession(locale)\`.`with`\`getSessionCredentials\` (returns \`SessionLookup\`: \`absent\` / \`ended\` / \`active\`), \`renewSessionCredentials\`, \`endSession\`, \`requireSession(locale)\`. The cookie's \`Max-Age\` is the row's 30-day cap plus \`COOKIE_GRACE_SECONDS\` (7 days), so a lapsed row is seen as \`ended\`, not \`absent\`; a refresh never changes either value. Renewal runs in \`withLockedSession\` (\`lib/db/session-repository.ts\`): one transaction (\`maxWait\` 5 s, \`timeout\` 15 s), \`SELECT … FOR UPDATE\` on the schema-qualified \`"bff"."session"\` via \`lockSessionRow\`, re-read, at most one NestJS refresh, then save of the credentials and \`access_token_expires_at\` only. (US-01-15-web)`
- **P6** — §11, second bullet: replace `Session or account state changes only in \`app/api\` route handlers, never in a Server Action.`with`Session or account state changes only in \`app/api\` route handlers, never in a Server Action. Exception: credential renewal (a \`bff.session\` row update only, no cookie, no delete) may run during a Server Component render (US-01-15-web).`
- **P7** — §11, the "GET route handlers change no session or account state, with one exception" bullet:
  replace from `deletes the session row and cookie only when` to the end of the bullet with
  `makes one \`getAccount()\` probe: \`session_missing\` (no cookie) → \`endSession()\` → \`/<locale>/login\`; \`session_invalid\` / \`session_expired\` (NestJS, or a cookie without a valid row) → \`endSession()\` → \`/<locale>/session-expired?reason=replaced|expired\` plus \`returnTo\` when \`internalReturnPath\` accepts it; anything else (ok, 5xx, network, timeout) → \`/<locale>/dashboard\` with nothing deleted, so an outage cannot loop. It never ends a session NestJS accepts. No query flag ends a session. (US-00-04-web, US-01-15-web)`
- **P8** — §11, the "A protected page's Server Component first awaits `requireAccount(locale)`" bullet: replace
  `and \`null\` for any failure other than \`session_invalid\`, … because Server Components cannot delete cookies.`with`and \`null\` for any other failure, in which case the page still renders and the profile button is neutral. On \`session_invalid\`, \`session_expired\` or \`session_missing\` it redirects to \`/api/session/clear?locale=<locale>&returnTo=<x-return-to>\` (\`returnTo\` omitted without the header, \`headers()\` read only on that branch), because Server Components cannot delete cookies.`

## For the human

- **Look at:**
  - `lib/db/session-repository.ts` `withLockedSession`: the transaction holds a pool connection
    for the length of one NestJS refresh (at most 5 s).
  - `lib/auth/session.ts` `lookupRow`: the three states.
  - `app/api/session/clear/route.ts`: the single probe.
- **Residual risks (unchanged):**
  - Spec Open points still apply:
    - lost rotation;
    - users land on Login in the meantime, until US-01-04-web adds `/session-expired` to
      `PUBLIC_PATHS`;
    - cookies set before deploy do not have the 7-day grace.
  - If the BFF and API clocks drift apart by more than 30 s, a token can expire in flight. The
    user then sees Session Expired `replaced`, with no retry (spec AC-2).
  - The clear-route GET can trigger one refresh when called cross-site. It is harmless, because it
    ends nothing that is still valid.
  - `implementation.md` v3's `updated_at` (21:05Z) is later than the wall clock at this review
    (19:04Z). This is cosmetic.
- **Follow-up (outside this diff):** `features/auth/utils/sign-in-failure.ts:5` has a local
  `type FieldErrors`. It is the same kind of §8 deviation as F1 and predates this story.
