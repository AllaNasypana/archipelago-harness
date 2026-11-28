---
id: US-00-06-web
epic: EPIC-00
layer: web
title: Server-only auth entry for proxy and route handlers
risk: high
depends_on: null
brd_refs: [NFR-001]
epic_refs: [D-01-35]
version: 2
---

# US-00-06-web — Server-only auth entry for proxy and route handlers

**As** a developer adding protected pages **I want** `proxy.ts` and the BFF route handlers to
load only server code from the `auth` feature **so that** client components added to the feature
never reach the Edge-checked server bundles.

- **AC-1** Given `next build` of `apps/web`, then it prints no warning about `BroadcastChannel`
  in the Edge Runtime (today reached from `features/auth/utils/session-channel.ts` through the
  `auth` barrel). _(D-01-35; epic-review F5)_
- **AC-2** Given `proxy.ts` and every BFF route handler that uses feature `auth` or `i18n`, then
  they import it through that feature's `server.ts`, which exports no client component or hook;
  and a Vitest scan of the transitive imports of every `features/*/server.ts` fails when one
  reaches a `'use client'` file or a feature's `components/` or `hooks/`. _(D-01-35; C1–C3)_
- **AC-3** Given the existing redirects of `proxy.ts` (web-patterns §2) and the auth route
  handlers, then they behave exactly as before: their existing tests pass unchanged.
  _(D-01-35; NFR-001)_

Notes: carry-over from EPIC-01 (D-01-35, epic-review F5), foundation work in feature `auth`; no
NestJS call changes. Scope covers features `auth` and `i18n`; pages keep
`index.ts`; AC-1 evidence is the recorded web build (C4). How the entry is shaped (a second barrel, `server-only` marking) is settled
at SPECIFICATION / PLANNING. If it settles a rule other features must follow (server vs client
entry of a feature), it is promoted to web-patterns §8 at HUMAN_ACCEPTANCE. Delivered first so the
Projects route handlers are written against the new entry. `risk: high`: touches the session
redirect path of `proxy.ts`.
