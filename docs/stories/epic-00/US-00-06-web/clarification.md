---
artifact_type: clarification
story: US-00-06-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-11-26T11:03:31Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-00/US-00-06-web/story.md, version: 2 }
---

# US-00-06-web — Clarification

## Questions

### Q1 [scope] — A server-only public entry next to `index.ts`

- **Status:** answered
- **Question:** `apps/web/AGENTS.md` and web-patterns §8 allow importing a feature only through
  its `index.ts`. Approve an exception: a second, server-only public entry for `proxy.ts` and
  route handlers? (a) `features/<feature>/server.ts` with server/pure code only, used by
  `proxy.ts` and `app/api/**`; pages keep `index.ts`. (b) Client exports move to `client.ts`;
  11 page/layout files and 5 page specs change (against AC-3, context R8). (c) Drop client
  re-exports from `index.ts` — not viable.
- **Why it matters:** sets the rule every later feature follows for its route handlers, and the
  size of the diff.
- **Recommended:** (a) — smallest diff, pages untouched, one-line rule for §8.
- **Answer:** "server.ts (Recommended)"
- **Decision:** A feature may have a second public entry `server.ts` (server/pure code only);
  `proxy.ts` and `app/api/**` route handlers import it; pages and components keep `index.ts`.

### Q2 [dependencies] — A server entry for `i18n` too

- **Status:** answered
- **Question:** auth's server utils and `proxy.ts` value-import `@/features/i18n`, whose
  `index.ts` re-exports `'use client'` modules. Does this story also add `features/i18n/server.ts`
  so the AC-2 check can follow the whole import graph? (b) No: the check covers `features/auth`
  only, i18n stays a known gap.
- **Why it matters:** one or two features in scope; a transitive or a shallow check.
- **Recommended:** (a) yes — otherwise the next client hook in i18n reaches `proxy.ts` again.
- **Answer:** "Так, i18n теж (Recommended)"
- **Decision:** `features/i18n/server.ts` is added; auth's server files and `proxy.ts` import
  i18n through it; the AC-2 check follows the whole import graph from each server entry.

### Q3 [acceptance] — How the AC-2 check works

- **Status:** answered
- **Question:** what implements "a check fails", and what counts as client code?
- **Why it matters:** the test file, and whether `eslint.config.mjs` changes.
- **Recommended:** a Vitest static scan (pattern of `lib/auth/server-only.spec.ts`) that follows
  relative and `@/` imports from each server entry and fails on a file starting with
  `'use client'` or under a feature's `components/` or `hooks/`. No ESLint rule, no dependency.
- **Answer:** "Vitest-скан (Recommended)"
- **Decision:** AC-2 is a Vitest static scan of the transitive import graph of every
  `features/*/server.ts`; client code = a file whose first statement is `'use client'`, or a file
  under a feature's `components/` or `hooks/`.

### Q4 [acceptance] — Evidence for AC-1

- **Status:** answered
- **Question:** CI runs `next build` but does not fail on warnings. Is a recorded
  `pnpm --filter @archipelago/web build` without the `BroadcastChannel` warning at
  IMPLEMENTATION and REVIEW enough, with the AC-2 test as the lasting guard?
- **Why it matters:** otherwise a build-log assertion (CI change, ops layer) is needed.
- **Recommended:** yes.
- **Answer:** "Так, записаний build (Recommended)"
- **Decision:** AC-1 is proven by a recorded `pnpm --filter @archipelago/web build` at
  IMPLEMENTATION and REVIEW; the AC-2 test is the lasting guard; no CI change.

## Decisions

- C1 (Q1): `features/auth/server.ts` is the entry of `proxy.ts` and `app/api/**`; `index.ts`
  stays for pages. The rule is promoted to web-patterns §8 at HUMAN_ACCEPTANCE.
- C2 (Q2): scope is two features, `auth` and `i18n`; each gets `server.ts`, and server code of
  one feature imports another feature through that feature's `server.ts`.
- C3 (Q3): the guard is a Vitest static scan over every `features/*/server.ts`, transitive.
- C4 (Q4): AC-1 evidence is the recorded web build output; CI is unchanged.

## Assumptions

## Out of scope

- Pages, layouts and components keep importing `index.ts` (context R5, R8).
- An ESLint import rule, a CI build-log check, new dependencies.
- Changes to `session-channel.ts`, the proxy redirects, route handler behavior, NestJS calls.

## Needs an ADR

- None.

## Spec checklist

- Public API of `features/auth/server.ts` and `features/i18n/server.ts`: which current exports
  move there (server/pure only); `index.ts` keeps re-exporting them for pages, or not.
- Every file whose import changes: `proxy.ts`, the 9 route handlers, auth server utils that use
  i18n.
- Whether `server.ts` starts with `import 'server-only'` (must resolve in the Proxy bundle; cite
  the Next.js doc).
- The AC-2 scan: entry discovery, import resolution (`@/`, relative, `index` files), the client
  criterion, a failing fixture or self-test proving it catches a client import.
- AC-1 evidence command; AC-3 regression test list (unit + `*.int-spec.ts`).
- Promote text for web-patterns §8 and the `apps/web/AGENTS.md` feature-imports line.

## Story changes

- AC-1 changed to: Given `next build` of `apps/web`, then it prints no warning about
  `BroadcastChannel` in the Edge Runtime (today reached from `features/auth/utils/session-channel.ts`
  through the `auth` barrel). _(D-01-35; epic-review F5)_
- AC-2 changed to: Given `proxy.ts` and every BFF route handler that uses feature `auth` or
  `i18n`, then they import it through that feature's `server.ts`, which exports no client
  component or hook; and a Vitest scan of the transitive imports of every `features/*/server.ts`
  fails when one reaches a `'use client'` file or a feature's `components/` or `hooks/`.
  _(D-01-35; C1–C3)_
- Notes: scope covers features `auth` and `i18n`; pages keep `index.ts`; AC-1 evidence is the
  recorded web build (C4).
