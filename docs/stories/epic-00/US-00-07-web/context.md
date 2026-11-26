---
artifact_type: context
story: US-00-07-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-11-26T11:26:28Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-00/US-00-07-web/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: 0867d14dc03c }
  - { path: apps/web/AGENTS.md, commit: 71854e74160a }
  - { path: apps/web/docs/web-patterns.md, commit: 71854e74160a }
  - { path: docs/architecture/module-map.md, commit: f0b42627d429 }
  - { path: apps/web/docs/patterns/06-suspense.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/02-proxy.md, commit: 71854e74160a }
  - { path: apps/web/docs/patterns/11-bff-session.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: 71854e74160a }
  - { path: apps/web/docs/patterns/12-tests.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/01-react-compiler.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/10-localization.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/13-browser-navigation.md, commit: 59e668675e37 }
  - { path: apps/web/docs/patterns/09-styles.md, commit: 59e668675e37 }
---

# US-00-07-web — Context

## Story in one line

The three signed-in pages (Dashboard, Account under `(protected)`; Welcome under `(onboarding)`)
stop awaiting `requireAccount` before any markup and stop setting `instant = false`; the session
is read inside `<Suspense>` so the page frame and a loading state paint at once, while an ended
session still redirects to Session Expired (D-01-25) and a missing cookie still goes to Login. The
story also rewrites the web pattern for it (§6), because every EPIC-02 Projects page follows it.

## Sources

### docs/product/archipelago-business-requirements.md

#### FR-003 — first acceptance criterion

> - Given an idle (7 d), expired (30 d) or replaced session, when a protected page/API is used, then access is denied and "Session Expired" is shown without a Dashboard bypass.

#### NFR-001

> - **Requirement:** The browser only ever holds an opaque HttpOnly Secure session cookie (plus a short-lived HttpOnly cookie during the Google flow); access/refresh tokens, Google codes and ID tokens never reach client code, storage or responses.

#### NFR-002

> - **Requirement:** Every read and write is authorized server-side against the user's Workspace; guessing IDs grants nothing; UI visibility is not authorization.

### docs/epics/EPIC-01_Authentication_and_User_Onboarding.md

#### SES-04

> **SES-04.** Expired/revoked sessions cannot access protected routes or APIs. Show **“Session Expired”** and prompt reauthentication. After successful recovery, return to a safe, permitted internal page if available, otherwise Dashboard. Do not offer unauthenticated Dashboard access on the expired-session screen.

#### SES-AC-08

> - **SES-AC-08:** Expired/revoked sessions cannot access protected routes/APIs.

#### SES-AC-09

> - **SES-AC-09:** Expired/revoked session shows Session Expired.

#### UI-03

> | UI-03 | Session Expired | Idle/absolute expiry, revoked by another login, reauthentication loading, Continue with Google | No Dashboard bypass before reauth; safe return URL after recovery; Google first, then “Log in with Email” |

### docs/stories/epic-01/decisions.md

#### D-01-37 — Decision

> - **Decision:** Today every `(protected)` and `(onboarding)` page awaits `requireAccount(locale)` before any markup and sets `export const instant = false` (web-patterns §6), so a navigation blocks on the session. The receiving epic moves these pages to reading the session inside `<Suspense>` so navigation can be instant, keeping the server-side redirect on an ended session (web-patterns §2, D-01-25); the web-patterns §6 rule is updated in that story. How is settled at its SPECIFICATION / PLANNING.

#### D-01-25 — Decision

> - **Decision:** Every BFF call to NestJS (`apps/web` `lib/api`) has a 5 s timeout; a timeout, like a 5xx or a network failure, is an ordinary unexpected failure and never ends the session. When NestJS ends a session (D-01-24), a page redirects to `/<locale>/session-expired?reason=<expired|replaced>&returnTo=<internal path>`: `session_expired` → `expired`, `session_invalid` → `replaced`; a BFF route handler answers `401 { code }` and the client redirects the same way. The session cookie outlives the BFF session row by 7 days (`Max-Age` = 30-day cap + 7 days), so a request that carries the cookie but has no valid local session (missing, or past the 30-day cap) is also an ended session and goes to Session Expired with `reason=expired` (FR-003, UF-03). Only a request without the session cookie keeps the normal login redirect.

### docs/epics/EPIC-02_Projects_Management.md

#### Carried over from EPIC-01 — D-01-37

> | D-01-37 | Protected pages move from `instant = false` to reading the session inside `<Suspense>`, keeping the server-side redirect on an ended session; `web-patterns.md` §6 is updated in that story. |

### docs/adr/ADR-001-web-testing.md

#### Decision 3 — Playwright

> 3. **Playwright** for a few end-to-end journeys (sign in, add a Contribution, finalize a week).
>    Added by the first story that delivers such a journey, not before.

#### Consequences — composing Server Components

> - Server Components that only compose data are covered by e2e, not by unit tests.

Not quoted, checked: `docs/stories/epic-02/decisions.md` has no entry that names this story
(D-02-01…04 affect Projects/Goals stories only). No other ADR binds the story: ADR-008 / ADR-010
reach it only through D-01-24/25 and web-patterns §11, which the packet already carries. The PRD
adds nothing the BRD and epics do not have. The design README has no mockup or correction for a
loading state of Dashboard, Account or Welcome.

## Existing code

| What                                                                      | Where (`apps/web/src/`)                                                         | Use                                                                                                                                                                                                                                                                                                                                                        |
| ------------------------------------------------------------------------- | ------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `requireAccount(locale)`                                                  | `features/auth/utils/require-account.ts`                                        | Reuse unchanged as the verdict: `Account` / `null` (page still renders) / `redirect('/api/session/clear?locale=…&returnTo=<x-return-to>')` on `session_invalid`, `session_expired`, `session_missing`. NestJS read in React `cache` (one call per request render, shared with `ShellProfile` and `UnverifiedBannerGate`); `headers()` read only on the redirect branch |
| `GET /api/session/clear`                                                  | `app/api/session/clear/` (web-patterns §11)                                     | Unchanged: ends the BFF session, then Session Expired with `reason` + `returnTo` (D-01-25), or Login for `session_missing`                                                                                                                                                                                                                                |
| `redirectBySession`, `PUBLIC_PATHS`, `RETURN_TO_HEADER`                   | `features/auth/utils/redirect-by-session.ts`, `features/auth/constants.ts`, `proxy.ts` | Unchanged: no cookie → `/<locale>/login` (AC-3); forwards `x-return-to`                                                                                                                                                                                                                                                                                    |
| Dashboard page                                                            | `app/[locale]/(protected)/dashboard/page.tsx`                                   | Change: drops `instant = false` and the top-level `await requireAccount`; h1 (`tabIndex={-1}`), subtitle, `<UnverifiedBannerGate locale>` (already an async Server Component that calls `requireAccount`)                                                                                                                                                  |
| Account page                                                              | `app/[locale]/(protected)/account/page.tsx`                                     | Change: drops `instant = false`; `<AccountEmail locale account>` needs the `Account` (renders `loadError` for `null`) and must move behind the boundary                                                                                                                                                                                                    |
| Welcome page                                                              | `app/[locale]/(onboarding)/welcome/page.tsx`                                    | Change: drops `instant = false`; fully static content, but still needs the session verdict (AC-2)                                                                                                                                                                                                                                                         |
| `(protected)/layout.tsx`                                                  | `app/[locale]/(protected)/layout.tsx`                                           | `instant = false` + `readSidebarCollapsed()` outside Suspense (AC-4); `ShellProfile` in its own Suspense with a neutral `ProfileMenu` fallback; `SignedOutListener`; no Suspense around `children`                                                                                                                                                         |
| `(onboarding)/layout.tsx`                                                 | `app/[locale]/(onboarding)/layout.tsx`                                          | `AuthLayout` + `SignedOutListener`; `instant = false` whose comment says it exists only because the page reads the session outside Suspense (Q4)                                                                                                                                                                                                           |
| `readSidebarCollapsed`, `setSidebarCookie`                                | `features/app-shell/`                                                           | Unchanged (AC-4)                                                                                                                                                                                                                                                                                                                                           |
| Specs that encode the old rule                                            | `dashboard/page.spec.tsx`, `account/page.spec.tsx`, `welcome/page.spec.tsx`, `(protected)/layout.spec.tsx`, `(onboarding)/layout.spec.tsx` | Assert `instant === false` on pages, "awaits requireAccount … does not build any markup before requireAccount has resolved (AC-6)", "no Suspense around children (AC-6)". They are **rewritten by the rule change of D-01-37**, not to hide a defect; TEST_FIRST names each replaced assertion                                     |
| `cacheComponents: true`, `partialPrefetching: true`, `reactCompiler: true` | `apps/web/next.config.ts` (Next.js 16.4.5)                                      | `instant` only works with `cacheComponents` (`03-api-reference/03-file-conventions/02-route-segment-config/instant.md`)                                                                                                                                                                                                                                     |

Next.js docs read (`apps/web/node_modules/next/dist/docs/01-app/`):
`03-api-reference/04-functions/redirect.md` L12 (redirect in a streaming context inserts a meta
tag and redirects on the client), `02-guides/instant-navigation.md` §"Opting out" L574–582,
`02-guides/authentication-with-cache-components.md` Steps 1–2 and 6,
`03-api-reference/03-file-conventions/02-route-segment-config/instant.md`.

## Answered by the repository

| #   | Question                                                                       | Answer                                                                                                                                                                                                                                                          | Source                                                                            |
| --- | ------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| R1  | Does the `(protected)` layout's `instant = false` (sidebar cookie) defeat AC-1? | No. `false` on a layout exempts only navigations **into** the segment from outside; navigations between sibling pages below it are still validated. Keeping it keeps AC-4 with no flash. Final call at SPECIFICATION (story Notes)                               | `instant-navigation.md` L574–580; `instant.md` "Disabling instant"                |
| R2  | Does AC-3 need code?                                                           | No. The proxy sends a request without the cookie to Login before any page renders; the story does not touch `proxy.ts`                                                                                                                                         | web-patterns §2; D-01-25 last sentence                                            |
| R3  | Does reading the session in two places (shell + page) cost two NestJS calls?   | No. `requireAccount` wraps `getAccount` in React `cache` (one call per request render)                                                                                                                                                                         | `require-account.ts`; §11 L24–27                                                  |
| R4  | Can `requireAccount` run inside `<Suspense>`?                                  | Yes. Under Cache Components a session read must sit behind a boundary; `headers()` for `returnTo` is read in the same boundary                                                                                                                                  | `authentication-with-cache-components.md` Step 2                                  |
| R5  | Does the client-navigation path change?                                        | No. An RSC navigation already receives `redirect()` from the page render and follows it today; only the first document load changes (HTTP 307 today → streamed in-page redirect, Q1)                                                                           | `redirect.md` L12; current page code                                              |
| R6  | What is "protected data" on these pages?                                       | The `Account` (name, email, verification state) and anything a later page loads from NestJS. Headings, subtitles and Welcome's feature list are static message texts                                                                                         | `get-account.ts` `Account`; `getMessages` texts                                   |
| R7  | Which pattern texts state the old rule?                                        | §6 L5–16 and L17–22 (`(onboarding)`), **and** §11 L24–27 ("A protected page's Server Component first awaits `requireAccount(locale)`"). Both must change, or the patterns contradict each other (story Notes name only §6)                                     | `06-suspense.md`, `11-bff-session.md`                                             |

## Questions for the human

### Q1 [bff / states] — blocking

- **Question:** Once the frame streams, `redirect()` inside the boundary is no longer an HTTP 307:
  Next.js inserts a meta-tag redirect into the stream (`redirect.md` L12). On a first document load
  with an ended session, the browser therefore paints the app shell (header, sidebar) and the
  page's static frame + loading state for a moment, then follows to `/api/session/clear` → Session
  Expired. No account data is rendered. Today's rule (§6 L5–8, US-00-04-web AC-6) exists precisely
  to stop the shell painting before the verdict. Is this brief paint acceptable under FR-003
  ("without a Dashboard bypass"), UI-03 and AC-2 ("redirected on the server")?
- **Why it matters:** decides whether AC-2 is read as "the server decides and no protected data
  reaches the browser" (testable on the rendered tree) or literally as an HTTP redirect, which
  only the blocking design (`instant = false`) gives — the opposite of D-01-37.
- **Recommended:** accept. It is the plain reading of D-01-37 ("keeping the server-side redirect"
  = the server takes the decision): the shell's links grant nothing, each page re-checks, and
  client navigations already work this way (R5). Reword AC-2 at SPECIFICATION to "the server
  render redirects to Session Expired with reason and return path, and no account or page data is
  in the response".

### Q2 [acceptance] — blocking

- **Question:** How is AC-1 ("without waiting for the session verdict") proven? The page specs
  call the page function and inspect the tree; they can show *where* the read sits (inside a
  `<Suspense>`, no `instant` export) but not that a navigation paints first.
- **Why it matters:** fixes the test level in PLANNING and whether a dependency is added.
- **Recommended:** structural unit tests (no `instant` export on any `(protected)`/`(onboarding)`
  page; the page returns its frame without awaiting the verdict; the verdict component sits inside
  `<Suspense>` with the fallback) plus a recorded dev check with the Navigation Inspector
  (`instant.md` "Inspecting loading states"). Playwright with `@next/playwright` `instant()`
  is a new dependency that ADR-001 Decision 3 ties to the first journey story; choose it only if
  the owner wants e2e because the story is `risk: high`.

### Q3 [bff] — blocking

- **Question:** The Cache Components auth guide (Step 1, Step 6) makes authenticated navigation
  instant with `'use cache: private'` on the session read. §11 says React `cache`, never
  `use cache`. Keep React `cache`?
- **Why it matters:** `getAccount` may renew credentials (a `bff.session` row write, §11 L9)
  during render, which does not belong in a cached scope; a private browser cache (default 5 min
  stale) could show the account after the session ended elsewhere, against AC-2 and SES-AC-08.
- **Recommended:** keep React `cache`; instant comes from the static frame and fallback, not from
  caching the account.

### Q4 [scope]

- **Question:** Does `(onboarding)/layout.tsx` drop its `instant = false`? Its only stated reason
  (the page reads the session outside Suspense) goes away; it reads no cookie itself.
- **Why it matters:** an unexplained `false` would survive into the EPIC-06 onboarding steps.
- **Recommended:** remove it and update its spec; the `(protected)` layout's `false` stays a
  SPECIFICATION decision (R1).

### Q5 [states / design / copy / a11y]

- **Question:** What sits outside the boundary on each page, and what is the fallback? No mockup
  or design correction covers these loading states.
- **Why it matters:** sets the UI states, the en/uk keys and the a11y of the swap.
- **Recommended:** outside the boundary: h1 + subtitle (Dashboard, Account) and, on Welcome, the
  whole static content; inside: one server "session gate" per page that awaits `requireAccount`
  and renders the account-dependent part (Dashboard: the Unverified banner gate; Account: the
  email card; Welcome: nothing visible). Fallback: the existing `.card` skeleton shape for the
  Account email card, nothing for Dashboard and Welcome; no new visible text. Keep the h1
  `tabIndex={-1}` and the Account card heading `ACCOUNT_EMAIL_HEADING_ID` (focus target after
  `409`) stable; if the fallback has a screen-reader status, it needs `en`/`uk` keys.

### Q6 [scope]

- **Question:** What does the new §6 rule say for later pages (Projects) whose own data reads can
  return a `session_*` code?
- **Why it matters:** the story is delivered before the Projects pages so they follow it (story
  Notes); a data read outside the gate could render before the verdict or redirect twice.
- **Recommended:** one rule: every NestJS read of a protected page runs inside a `<Suspense>`
  boundary and maps a `session_*` failure through `requireAccount`'s redirect (or the same
  `/api/session/clear` route); no page awaits the session before its frame; no page under
  `(protected)`/`(onboarding)` exports `instant = false`. §11 L24–27 is reworded to match (R7).

## Needs an ADR

None. The change is a web pattern (§6, §11) decided by D-01-37; no project-wide convention of
AGENTS.md §5 is opened.

## Drift

None between sources. Internal tension: §6 L5–8 cites US-00-04-web AC-6 (shell must not paint
before the verdict); D-01-37 (human, 2026-11-24) supersedes it for this story — see Q1.

## Mockups (web)

None for the loading states. App shell reference only, unchanged:
`docs/design/mockups/general/alignment-dashboard.png` (header, sidebar, collapse — AC-4).
