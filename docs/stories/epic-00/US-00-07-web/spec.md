---
artifact_type: specification
story: US-00-07-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-11-26T11:39:10Z
produced_by: spec-writer
inputs:
  - { path: docs/stories/epic-00/US-00-07-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-07-web/context.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-07-web/clarification.md, version: 1 }
risk: high
---

# US-00-07-web — Read the session inside Suspense on protected pages

## Summary

Dashboard, Account and Welcome stop awaiting `requireAccount` before their markup and stop
exporting `instant = false`; each reads the session in a gate inside `<Suspense>`, so the static
frame paints at once. An ended session still redirects to Session Expired from the server render
(D-01-25); no account data reaches the browser. Web-patterns §6 and §11 are rewritten to D-02-05.

## Acceptance criteria

- **AC-1** Given a signed-in user opening Dashboard, Account or Welcome, then the page function
  returns its frame (h1, subtitle; all of Welcome) without awaiting `requireAccount`, the only
  session read is a gate inside `<Suspense>`, and no `page.tsx`/`layout.tsx` under `(protected)`
  or `(onboarding)` exports `instant` except `(protected)/layout.tsx`. _(D-01-37, D-02-05, C2, C5)_
- **AC-2** Given the session cookie but an ended session (`session_invalid`, `session_expired`, or
  no valid row), when a protected page renders, then its gate throws `requireAccount`'s redirect
  to `/api/session/clear?locale=…&returnTo=…` → Session Expired with `reason` and `returnTo`, and
  no gate renders an `Account` field; a brief paint of shell and static frame on a first load is
  allowed. _(D-01-25, D-02-05, SES-AC-08, FR-003, NFR-002, C1)_
- **AC-3** Given no session cookie, then the proxy still redirects to `/<locale>/login`; no code
  change. _(FR-003, §2, R2)_
- **AC-4** Given a stored `sidebar_collapsed` cookie, then the `(protected)` layout still reads it
  outside `<Suspense>` and passes it to `AppShell` (no flash). _(D-01-37, US-00-04-web)_
- **AC-5** Given an account read failing for another reason (`null`), then Dashboard shows no
  banner, Account's card shows `account.email.loadError`, Welcome renders unchanged. _(C5, §11)_
- **AC-6** The session read stays in React `cache` (one NestJS call per request render, shared by
  `ShellProfile` and the page gate); no `'use cache'` variant is added. _(C3, D-02-05)_
- **AC-7** Given Account while its gate is pending, then a `.card` fallback with
  `aria-busy="true"` shows, without `ACCOUNT_EMAIL_HEADING_ID`; the h1 `tabIndex={-1}` of
  Dashboard and Account is kept. _(C5)_

## Out of scope

- `proxy.ts`, `redirectBySession`, `/api/session/clear`, `requireAccount`, `getAccount`:
  unchanged (R2).
- Playwright and any new dependency (C2, ADR-001 Decision 3). ADR-001 "composing Server
  Components → e2e": the page specs already exist and stay structural unit tests by C2.
- Caching the account or session (C3).
- NFR-001, SES-04, SES-AC-09, UI-03: met unchanged (no credential path, Session Expired page or
  redirect target changes).

## Design — web

### Route

| Item | Decision |
| --- | --- |
| Pages | dashboard, account, welcome: drop `instant = false` and the top-level `await requireAccount`; `generateMetadata` unchanged |
| `(onboarding)/layout.tsx` | Drops `instant = false` and its comment (C4) |
| `(protected)/layout.tsx` | **Keeps** `instant = false`, code unchanged: it reads the sidebar cookie outside `<Suspense>` (AC-4), which needs the highest `instant` in the tree to be `false` (`03-api-reference/03-file-conventions/02-route-segment-config/instant.md` "Disabling static shell validation"; `02-guides/authentication-with-cache-components.md` Step 2) |
| Effect of that `false` | Dashboard ↔ Account stay validated and get the prefetched frame; entering `(protected)` from outside (Welcome → Dashboard) waits for the layout's cookie read only, never the NestJS verdict (`02-guides/instant-navigation.md` "Opting out") |
| Validation | No `instantInsights` config, so every page without `instant` is validated at `'warning'` in dev (`instant.md` "Configuring validation defaults") |
| Redirect | Thrown inside the gate: a streamed meta-tag redirect on a first load, followed on an RSC navigation (`03-api-reference/04-functions/redirect.md`; C1, R5) |
| `loading.tsx` | None: the page's static frame is the instant UI |

### Components (`apps/web/src/`)

| File | Content |
| --- | --- |
| `app/[locale]/(protected)/dashboard/page.tsx` | h1 `.page-title` `tabIndex={-1}`, `p.page-subtitle`, `<Suspense fallback={null}><UnverifiedBannerGate locale /></Suspense>` |
| `app/[locale]/(protected)/account/page.tsx` | h1, subtitle as today, `<Suspense fallback={<AccountEmailFallback locale />}><AccountEmailGate locale /></Suspense>` |
| `app/[locale]/(onboarding)/welcome/page.tsx` | Static content unchanged + `<Suspense fallback={null}><SessionGate locale /></Suspense>` |
| `features/auth/components/account-email-gate.tsx` (new) | `AccountEmailGate({ locale })`: awaits `requireAccount(locale)`, renders `<AccountEmail locale account />` |
| `features/auth/components/account-email-fallback.tsx` (new) | `AccountEmailFallback({ locale })`: `section.card` `aria-busy="true"`, one-off min height, sr-only `common.loading`; no heading, no id |
| `features/auth/components/session-gate.tsx` (new) | `SessionGate({ locale }): Promise<null>`: awaits `requireAccount(locale)` for its redirect only |
| `features/auth/index.ts` | Adds the three; `requireAccount` stays exported |
| Unchanged | `UnverifiedBannerGate`, `AccountEmail`, `ShellProfile`, `require-account.ts`, `(protected)/layout.tsx`, `features/app-shell` |

No page imports `requireAccount` any more (§8: one job per component, pages only compose).

### Form

None.

### UI states

| Page | Gate pending | Account | `null` | Ended session |
| --- | --- | --- | --- | --- |
| Dashboard | h1 + subtitle | banner per `isUnverifiedBannerShown` | no banner | redirect, no banner |
| Account | h1 + subtitle + fallback | `AccountEmail` | `loadError` card | redirect, no `AccountEmail` |
| Welcome | full static page | same | same | redirect |

Profile menu unchanged (`ShellProfile` in its own `<Suspense>`).

### Design

No mockup or correction covers these states (context → Mockups); app shell unchanged. Reused:
`.card`, `.page-title`, `.page-subtitle`, `sr-only`; no new class or token (§9 one-off height).

### Strings

No new keys; the fallback reuses `common.loading` (en "Loading…", uk "Завантаження…").

### BFF and data

| Item | Behavior |
| --- | --- |
| Read | `requireAccount` → `getAccount` in React `cache`, one call per request render (R3, C3) |
| `session_invalid` / `session_expired` / `session_missing` | `redirect('/api/session/clear?locale=…&returnTo=<x-return-to>')` → Session Expired `reason=replaced\|expired` (D-01-25) |
| Other failure | `null`, page renders (AC-5) |
| Session effects | None new |

### Accessibility

Focus targets unchanged; `ACCOUNT_EMAIL_HEADING_ID` only on the real card (focus after `409`).
Fallback: `aria-busy`, sr-only text, nothing focusable. Welcome: Skip for Now stays the only
focusable element. `router.refresh()` (after `409`, email verified) runs in a transition, so a
revealed boundary does not show its fallback again and the focused node survives.

### Pattern texts (IMPLEMENTATION writes `apps/web/docs/patterns/`)

| Where | New content (D-02-05; ≤5 lines per rule) |
| --- | --- |
| `06-suspense.md` L5–16 | `(protected)`: no `loading.tsx`, no `<Suspense>` around `children` — each page owns its boundaries, its static frame is the instant UI. Layout keeps `instant = false` for the sidebar cookie (reason above). Pages: every NestJS read in a gate inside `<Suspense>`, never awaited before the frame; no `instant` export; first load may paint the frame before the streamed redirect. (US-00-07-web, D-02-05) |
| `06-suspense.md` L17–22 | `(onboarding)`: `AuthLayout`, no `loading.tsx`, no `instant` export, session read in a gate as above; proxy note kept |
| `11-bff-session.md` L24–27 | "A protected page reads the session in a gate inside `<Suspense>` that awaits `requireAccount(locale)`"; a page data read returning `session_*` takes the same redirect; rest kept |
| Code comments | Old §6 comments on the pages and the `(onboarding)` layout removed |

### Tests (for PLANNING)

| AC | Test |
| --- | --- |
| AC-1 | Page specs: page resolves while `requireAccount` never settles and calls it 0 times; gate inside `<Suspense>` with the stated fallback. New glob spec over `(protected)/**` and `(onboarding)/**` `page.tsx`/`layout.tsx`: no `instant` export except `(protected)/layout.tsx` (precedent `features/server-entries.spec.ts`). Navigation Inspector dev check in implementation.md: Dashboard ↔ Account frame before verdict; Welcome → Dashboard waits only for the layout; ended-session first load ends on Session Expired; Account Resend → `409` → focus on the Email heading, no fallback flash. `pnpm build` passes (Welcome's static shell is validated again once `(onboarding)` drops its `false`) |
| AC-2 | `AccountEmailGate`, `SessionGate` specs: `requireAccount` called with the locale, `NEXT_REDIRECT` propagates, nothing rendered; existing `require-account.spec.ts`, `unverified-banner-gate.spec.tsx`, `route.int-spec.ts` |
| AC-3 | Existing `redirect-by-session.spec.ts` |
| AC-4 | Kept `(protected)/layout.spec.tsx` sidebar and `instant === false` tests; `read-sidebar-collapsed.spec.ts` |
| AC-5 | Gate spec `null` → `AccountEmail account={null}`; Welcome spec with `null` |
| AC-6 | Existing `require-account.spec.ts`; glob spec: no `'use cache'` under `app/[locale]` and `features/auth` |
| AC-7 | `AccountEmailFallback` spec: `.card`, `aria-busy`, en/uk text, no heading id; page specs keep h1 `tabIndex={-1}` |

Replaced assertions (rule change D-01-37 / D-02-05, not hiding a defect): `instant === false` in
the three page specs and the `(onboarding)` layout spec; "does not build any markup before
requireAccount has resolved", "awaits requireAccount with the route locale" and "propagates the
redirect" in the page specs (move to gate specs); Welcome "imports requireAccount" (now
`SessionGate`); Account "renders one AccountEmail with { locale, account }" and the `null`
pass-through (move to the `AccountEmailGate` spec).

## Open points

- D-02-05 was recorded in the epic-02 decisions after context.md was built; it equals
  clarification C1, C3 and Q6, which this spec meets.
- `(protected)/layout.tsx` comment and spec titles citing US-00-04-web AC-6 may be re-pointed to
  D-02-05 where touched; behavior unchanged.
