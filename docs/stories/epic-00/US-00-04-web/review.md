---
artifact_type: review
story: US-00-04-web
layer: web
version: 1
status: APPROVED
verdict: PASS
updated_at: 2026-11-14T21:13:39Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-00/US-00-04-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-04-web/spec.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-04-web/plan.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-04-web/tests.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-04-web/implementation.md, version: 1 }
  - { path: docs/stories/epic-01/US-01-13-api/spec.md, version: 1 }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/web/AGENTS.md, commit: e417318873ab }
  - { path: apps/web/docs/web-patterns.md, commit: 7eb57fc0e3ef }
---

# US-00-04-web — Review

Diff reviewed: `git diff 1963cf3` plus untracked files, `apps/web` only. `README.md` was changed
before this story and is not reviewed.

## Verdict

PASS. All checks are green, all 20 test-file hashes match `tests.md`, every AC is covered, and
manual checks (1), (2a), (2b) and (3) passed against real servers. No finding is blocking.

## Checks

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up` | 0 | postgres and mailpit up |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | generated |
| `pnpm turbo run lint typecheck test build` | 0 | `Tasks: 12 successful, 12 total`. api: 29 test files passed, lint 0 warnings and 0 errors. web: 60 test files passed. web build passed: `/[locale]/dashboard` is `ƒ` (dynamic), proxy bundled |
| `pnpm --filter @archipelago/web test:int` | 0 | 3 files, 68 tests passed |
| `shasum -a 256 -c` over the 20 files listed in `tests.md` | 0 | 20/20 `OK`. The implementor's accidental prettier rewrite of 7 files was fully reverted |
| Plan check 4: `grep -rn "@/features" src/lib src/hooks` (non-spec) | – | nothing |
| Plan check 4: `grep -rn "@/features/" src/components/layout src/components/ui` (non-spec, excluding `@/features/i18n`) | – | nothing |
| Plan check 5: `package.json` and peers | – | `@radix-ui/react-dialog` `1.3.1`, `@radix-ui/react-tooltip` `1.4.1`, both pinned exact. Both declare `peerDependencies.react` `^16.8 \|\| ^17.0 \|\| ^18.0 \|\| ^19.0 \|\| ^19.0.0-rc`, and the installed `react` is `19.3.0`, so the range is satisfied. I did not re-run `pnpm install` to watch for a printed warning. |
| `pnpm --filter @archipelago/api test:e2e` | not run | Not needed: this is a web story and changes no api code |

### Manual checks (plan Checks 6)

Environment: local `archipelago` DB (`pnpm db:up`), and the user's already-running NestJS
(`apps/api/dist/main`, :3001). The web app ran twice: the user's `next dev` on :3000, and the
fresh `pnpm build` output started with `next start -p 3100` (`APP_ORIGIN=http://localhost:3100`).
Browser checks used headless Google Chrome, driven over the DevTools protocol by a Node script
in the session scratchpad. I created one local test user (`review@test.archipelago.local`, Full
Name «Олена Петренко»). To make NestJS refuse a session, I raised `app.users.session_generation`,
which is ADR-010's "newer sign-in" case and has the same effect as an expired access token. The
dev DB had 0 users before.

| # | Check | Result |
| --- | --- | --- |
| (1) | 360 × 740, `/en/dashboard` and `/uk/dashboard`, drawer closed and open | **Pass.** `scrollWidth = clientWidth = 360` in both locales, closed and open. The header does not overflow (`header.scrollWidth = 360`). The sidebar is hidden, the name text is visually hidden, and the header shows Menu, Logo, EN / УКР and the «ОП» avatar. The drawer opens as `role=dialog aria-modal=true` with focus on Dashboard / Дашборд. Escape closes it and focus returns to Menu / Меню. Screenshots looked right. |
| (2a) | Hard load of `/en/dashboard` into a refused session | **Pass.** Dev server: the first response is a **307** to `/api/session/clear?locale=en`, and its body has no `<header>`, `<nav>` or `<main>`. Prod server: the first response is a **200 with a client-side redirect**. Its body is `<body><div hidden=""></div></body>` plus the `NEXT_REDIRECT` payload, with no shell markup. `clear` then deleted the `bff.session` row, sent `__Host-session=; Max-Age=0`, and returned 307 to `/en/login`. A replayed stale cookie gives dashboard → clear → login, with no loop. In Chrome (prod), a DOM observer installed before any page script recorded **no** header, sidebar nav or "Dashboard" `h1`. The page ended on `/en/login` with no cookies left. |
| (2b) | Client navigation from `/en` (public, outside `(protected)`) into a refused session (F9) | **Pass.** `router.push('/en/dashboard')` after the refusal: the observer recorded **no** shell element. The page ended on `/en/login`, the row count went 1 → 0, and no cookies were left. The RSC request for `/en/dashboard` answered with the redirect, and the router followed it to `/en/login`. **Positive control:** the same navigation with a valid session recorded `header`, `sidebar-nav` and `h1 Dashboard`, so the observer does see the shell when it is inserted. |
| (2b) P9 | Prefetch and hover of sidebar links with a valid session | **Pass.** On prod with viewport prefetch, plus pointer and mouse hover over every link: the page stayed on `/en/dashboard`, the row was kept, and the cookie was kept. |
| (3) | Collapse persistence | **Pass.** Collapse set `sidebar_collapsed=1`. The server HTML of `/en/dashboard` already renders the Expand control, so there is no expanded first paint. After a reload the control reads Expand. Going to `/en/goals` (404, "Page not found — Archipelago") and back keeps it collapsed. |
| (2a) cache | One NestJS call per request | Not measured. The api does not log requests, and I did not add instrumentation. The `cache` wrapper is in place (`require-account.ts:8`). |

Happy path (dev and prod): the dashboard renders the `h1` "Dashboard", the subtitle, the
"Main navigation" nav, «ОП» and «Олена Петренко», with title "Dashboard · Archipelago". The HTML
contains no `eyJ` (JWT), no `Bearer` and no session ID.

## AC coverage

| AC | Test | Passing |
| --- | --- | --- |
| AC-1 | `lib/utils/initials.spec.ts`, `components/layout/profile-menu.spec.tsx`, `features/auth/components/shell-profile.spec.tsx`, `components/layout/app-header.spec.tsx`; below-`md` layout by manual check (1) | yes |
| AC-2 | `lib/utils/active-path.spec.ts`, `components/layout/sidebar-nav.spec.tsx`, `components/layout/app-sidebar.spec.tsx`, `hooks/use-sidebar-collapse.spec.ts`, `features/app-shell/utils/*.spec.ts`, `features/app-shell/actions/set-sidebar-cookie.spec.ts`, `app/[locale]/(protected)/layout.spec.tsx`; no flash on reload by manual check (3) | yes |
| AC-3 | `components/layout/nav-drawer.spec.tsx`, `app-header.spec.tsx`, `app-shell.spec.tsx`; 360 px by manual check (1) | yes |
| AC-4 | `components/layout/profile-menu.spec.tsx` | yes |
| AC-5 | `app/[locale]/(protected)/dashboard/page.spec.tsx`, `features/i18n/utils/app-shell-messages.spec.ts` | yes |
| AC-6 | `lib/api/get-account.spec.ts`, `features/auth/utils/require-account.spec.ts`, `dashboard/page.spec.tsx`, `(protected)/layout.spec.tsx`, `app/api/session/clear/route.int-spec.ts`; "nothing paints" by manual checks (2a) and (2b) | yes |
| AC-7 | `lib/api/get-account.spec.ts`, `require-account.spec.ts`, `profile-menu.spec.tsx` (neutral variant), `route.int-spec.ts` (500 / other 401 / 503 / network → dashboard, nothing deleted) | yes |

### Implementation deviations judged

| Deviation | Judgement |
| --- | --- |
| `lib/auth/session.ts`: `now?: Date`, with the clock read after `cookies()` and the row lookup | **Accepted.** The build proved the need: Cache Components refuses `new Date()` before request-time access. Behavior is unchanged and existing session tests stay green. It departs from the web-patterns §12 wording, so it is promoted (P8). |
| `SheetContent` `onOpenAutoFocus` focuses the first `a[href], button` | **Accepted.** AC-3 / spec Accessibility require focus on the first link. Radix's own choice was the Close button. Tested in `nav-drawer.spec.tsx` and confirmed in Chrome (focus on Dashboard / Дашборд). |
| Explicit `aria-modal="true"` on the Sheet content | **Accepted.** Spec Accessibility requires it, Radix does not set it, and `tests.md` anticipated this. |
| `use-nav-drawer` reduced, `toggle` synchronous, profile panel rendered only while open | **Accepted.** These are simplifications within the plan's intent. |

## Findings

No blocking findings.

| # | Severity | Part | File:line | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| N1 | non-blocking | Readability | `apps/web/src/components/ui/sheet.tsx:45` | The generic `components/ui` Sheet labels its close button with the app-shell-specific key `appShell.closeMenu`. A second Sheet (for example a §3 dialog) would read "Close menu". | When a second Sheet arrives, take the close label as a prop or from a generic key such as `common.close`. |
| N2 | non-blocking | Boundaries | `apps/web/src/hooks/use-nav-items.ts:2` | `src/hooks` imports `@/components/layout/nav-items`, so the dependency runs from hooks to components while components use hooks. This follows the plan's file placement, and there is no cycle at module level. | Optionally move the `navItems` constant next to the hook (or to `lib`) in a later touch. |
| N3 | non-blocking | Readability / efficiency | `apps/web/src/app/api/session/clear/route.ts:15` | For a valid row, `getSession()` and then `getAccount()` → `getSessionCredentials()` read the same BFF row twice. The spec accepted this. | None required. Possible later simplification: decide from `getAccount()` alone. |
| N4 | non-blocking | Contract (rule text) | `apps/web/src/lib/auth/session.ts:24,53,58` | `now?: Date` departs from web-patterns §12 "takes `now: Date = new Date()`". It is justified above. | Promote P8. |
| N5 | info | Correctness | `apps/web/src/components/layout/profile-menu.tsx:35` | `aria-label` is set only for `fullName === null`. An empty `fullName` string would leave the button without an accessible name. This cannot happen today: `full_name` is `NOT NULL` and backfilled non-empty (spec, initials edge case). | None now. Revisit if `fullName` can ever be blank. |
| N7 | non-blocking | Readability (file roles) | `apps/web/src/components/layout/nav-items.ts:14,16`, `apps/web/src/hooks/use-nav-items.ts:5-6`, `apps/web/src/hooks/use-sidebar-collapse.ts:3` | Types are declared outside a `types.ts`: `NavKey`, `NavItem`, `NavLink`, `NavLabels`, `Persist`. I judged this **not** a §8 break. apps/web AGENTS.md states the rule for "the feature's `types.ts`", and these files are in non-feature folders (`components/layout`, `src/hooks`). The new feature code (`features/app-shell`, `features/auth` additions) declares no type except `ShellProfileProps`. Non-feature precedent is the same: `lib/db/session-repository.ts` (`SessionRow`), `lib/utils/split-minutes.ts` (`HoursAndMinutes`), `lib/auth/session-cookie.ts` (`CookieStore`). The counter-signal: §8's explicit carve-out for `FieldControlProps` in `components/ui` suggests the rule may be meant to cover `components/*`. | If the human reads §8 as covering `components/*` and `src/hooks`, move the exported ones to `src/types/nav.ts` in a later touch, and state the scope in §8. |
| N8 | non-blocking | Readability (file roles) | `apps/web/src/app/[locale]/(protected)/layout.tsx:15-16`, `dashboard/page.tsx:11-13`, `components/layout/app-sidebar.tsx:20`, `sidebar-nav.tsx:54` | The layout calls `resolveLocale` and `readSidebarCollapsed`, and the page calls `resolveLocale`, `requireAccount` and `getMessages`. That is more than §8's "one feature helper call", but the approved spec designs exactly this, and `(auth)/login/page.tsx` already pairs `resolveLocale` with `getMessages`. The two components call `useId()` next to their one hook; `components/ui/field.tsx` is precedent. No branching or data mapping. | None. |
| N6 | info | Correctness | – | A hard load into a refused session redirects as a 307 under `next dev` and as a 200 with a client-side redirect under `next start`. Both are allowed by spec AC-6 / `redirect.md`, and in both nothing from `(protected)` reaches the DOM. | None. |

## Promote

Approving the story applies these verbatim to `apps/web/docs/web-patterns.md`.

- `P1` — §11, replace the bullet that starts "GET route handlers change no session or account
  state, with one exception:" with:
  "- GET route handlers change no session or account state, with one exception:
  `GET /api/session/clear` deletes the session row and cookie only when they already mean
  "signed out": no valid BFF row, or a valid row whose credential NestJS refuses with
  `401 session_invalid` (probed with `getAccount`, ADR-010 "BFF"). It never ends a session NestJS
  accepts. Any other failure (5xx, network) sends the user to `/<locale>/dashboard` with nothing
  deleted, so an outage cannot loop. No query flag ends a session. (US-00-04-web)"
- `P2` — §11, replace the bullet that starts "A protected page's Server Component calls
  `requireSession(locale)`" with:
  "- A protected page's Server Component first awaits `requireAccount(locale)` from
  `@/features/auth`. It returns `{ fullName }` on success, and `null` for any failure other than
  `session_invalid`, in which case the page still renders and the profile button is neutral. On
  `session_invalid`, including no stored credentials, it redirects to
  `/api/session/clear?locale=<locale>`, because Server Components cannot delete cookies. The
  NestJS read is wrapped in React `cache` (once per request render, never `use cache`), and the
  redirect stays outside `cache`. Pages no longer call `requireSession`. (US-00-04-web)"
- `P3` — §7, add after the "`lib/api` layout (US-01-01-web)" bullet:
  "- Authenticated adapters (US-00-04-web, `lib/api/get-account.ts`): credentials come only from
  `getSessionCredentials()`. A `null` result returns
  `{ ok: false, status: 401, error: { code: 'session_invalid' } }` without calling NestJS.
  Otherwise the call sends `Authorization: Bearer <accessToken>` with `cache: 'no-store'`, and
  `X-Client-Ip` only for rate-limited endpoints (D-01-16). A 200 body is shape-checked, and only
  the fields the UI needs are returned. No timeout is set until one is decided."
- `P4` — §6, add after the first bullet ("Each route segment gets `loading.tsx` …"):
  "- Exception, `(protected)`: no `loading.tsx`, and no `<Suspense>` around `children` in
  `(protected)/layout.tsx` or `[locale]/layout.tsx`. Otherwise the shell could paint before the
  page's `requireAccount` verdict (US-00-04-web AC-6). Slow parts inside a page still get their
  own `<Suspense>`.
  - `(protected)/layout.tsx` sets `export const instant = false`
    (`03-api-reference/03-file-conventions/02-route-segment-config/instant.md`). This lets it read
    the sidebar cookie outside `<Suspense>` and render the stored state with no flash. It awaits
    only that cookie, never the session. The profile part is `ShellProfile` in its own
    `<Suspense>` with a neutral `ProfileMenu` fallback. (US-00-04-web)"
- `P5` — §8, add after the bullet that starts "`components/ui` and `components/layout` hold
  generic primitives":
  "- `lib` never imports a feature: features depend on `lib`, never the reverse.
  `SESSION_COOKIE` lives in `lib/auth/constants.ts`. (US-00-04-web)
  - Hooks used only by `components/layout` or `components/ui` live in `src/hooks` and import no
    feature. When a layout component needs a feature's Server Function, the route passes it in
    as a prop (`onCollapsedChange={setSidebarCookie}`), so the component never imports the
    feature. (US-00-04-web)"
- `P6` — §11, append to the bullet "Session or account state changes only in `app/api` route
  handlers …":
  " `setSidebarCookie` is the second such action. It writes the `sidebar_collapsed` cookie
  (`1`/`0`, `path=/`, `sameSite: 'lax'`, `secure` in production, 1 year, not HttpOnly) and
  ignores any value that is not a boolean. It lives in `features/app-shell`, the feature that
  owns the remembered sidebar state, which also exports `readSidebarCollapsed()` for the
  `(protected)` layout. (US-00-04-web)"
- `P7` — §3, add after "Close with `router.back()` …":
  "- The dialog primitive is `components/ui/sheet.tsx` (Radix Dialog: focus trap, Escape, outside
  click, focus return; `aria-modal="true"` is set explicitly), and tooltips use
  `components/ui/tooltip.tsx` (Radix Tooltip: hover and keyboard focus, Escape). Radix
  primitives are hand-written shadcn-style files, and each `@radix-ui/*` package is pinned
  exact. (US-00-04-web)"
- `P8` — §12, append to the "Time:" bullet:
  " Exception under Cache Components: a server function that also reads request data
  (`cookies()`, the database) takes `now?: Date` and reads `now ?? new Date()` only after those
  reads. A clock read before any request-time access fails prerendering (`lib/auth/session.ts`,
  US-00-04-web)."

## For the human

- **Look at first in the diff:**
  - `apps/web/src/app/api/session/clear/route.ts`: the new branch that ends a refused session;
  - `apps/web/src/features/auth/utils/require-account.ts`: the redirect outside `cache`;
  - `apps/web/src/app/[locale]/(protected)/layout.tsx`: `instant = false`, and no `Suspense`
    around `children`;
  - `apps/web/src/lib/auth/session.ts`: the clock-order change.
- **F10, still open (your decision, not a defect).** There is still no timeout on NestJS calls.
  Because the page now awaits the account read, a hung NestJS call stalls the whole page. If
  you want a timeout, decide it as a project-wide `lib/api` convention.
- **§8 type scope (N7), worth one decision.** Does "types live in `types.ts`" cover
  `components/*` and `src/hooks`, or only features? I read it as feature-only, which is the
  wording and the existing `lib` practice. If you read it the other way, the five nav types move
  in a later touch, and §8 should state the scope.
- **Manual-check caveat.** (2a) and (2b) refused the session through a `session_generation`
  bump, not by waiting out the 15-minute access token. NestJS answers `401 session_invalid` in
  both cases (US-01-13-api spec, error table). The "one NestJS call per request" claim was not
  measured.
- **Local data left by this review** (dev DB `archipelago`): user `review@test.archipelago.local`,
  its `app.auth_sessions` rows, and 2 `bff.session` rows. I did not delete them (no destructive
  DB commands in this stage). To remove them:
  `DELETE FROM bff.session WHERE user_id = (SELECT id FROM app.users WHERE email='review@test.archipelago.local'); DELETE FROM app.auth_sessions WHERE user_id = (SELECT id FROM app.users WHERE email='review@test.archipelago.local'); DELETE FROM app.users WHERE email='review@test.archipelago.local';`
  The fresh `pnpm build` output in `apps/web/.next` is left in place, and your `next dev`
  (:3000) and NestJS (:3001) were used but not restarted.
- **Follow-ups:**
  - US-01-15-web must try renewal before `clear` and `requireAccount` treat `session_invalid`
    as final;
  - US-01-05-web adds Log out to the profile panel and may switch it to the menu-button
    pattern;
  - removing the now page-unused `requireSession` is a later decision.
