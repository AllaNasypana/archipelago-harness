---
artifact_type: clarification
story: US-04-20-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-08T12:10:00Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-04/US-04-20-web/story.md, version: 2 }
---

# US-04-20-web — Clarification

## Questions

### Q1 [scope] — What AC-2 delivers and where the page-side read lives

- **Status:** answered
- **Question:** AC-2 names server pages (Create/Edit Goal, Contributions) that this story does not touch. Does this story deliver only the `lib/api` adapter and the route (a), or also a page helper (React `cache` + `redirectIfSessionEnded`) in a new web feature with a module-map row (b)? `lib` cannot import `@/features/auth` (pattern 08); the module map has no web feature for weeks.
- **Why it matters:** the AC → test matrix for AC-2, whether a new feature and module-map row appear, and what US-00-25-web's spec wires.
- **Recommended:** a) — shared code only after a second feature needs it (apps/web AGENTS.md); D-04-16 asks for "that route and its server adapter", which a) gives.
- **Answer:** "Adapter + route (Recommended)"
- **Decision:** This story delivers `lib/api/get-today.ts` (server-only) and the BFF `GET` route that calls it; no page helper, no new feature, no module-map row. AC-2 is proven by the adapter's unit spec and by the route using that same adapter. US-00-25-web adds its `requireToday(locale)` helper in `features/goals`; it moves to shared code when a second feature needs it.

### Q2 [bff] — Browser request or TanStack hook

- **Status:** answered
- **Question:** Does this story add a browser request (`requests/get-today.ts`) or a TanStack hook for the route, or only the route?
- **Why it matters:** files in a `features/` folder with no consumer yet.
- **Recommended:** only the route; the first client consumer (Add dialog, US-04-04-web) adds its request and query key in its feature.
- **Answer:** "Only the route (Recommended)"
- **Decision:** No browser request, query key or hook in this story; the first client consumer adds them in its feature.

### Q3 [bff] — Strictness of the 200 body check

- **Status:** answered
- **Question:** Does the adapter check three strings, or three `YYYY-MM-DD` values?
- **Why it matters:** a strict calendar check needs a helper in `lib`; the existing one is in `features/goals`, which `lib` cannot import.
- **Recommended:** a `/^\d{4}-\d{2}-\d{2}$/` pattern check in the adapter, so a malformed answer becomes `unexpected`; full calendar validity stays the api's (ADR-006, pattern 07 "shape-checked").
- **Answer:** "YYYY-MM-DD pattern (Recommended)"
- **Decision:** The adapter accepts a `200` only if `today`, `weekStart`, `weekEnd` each match `/^\d{4}-\d{2}-\d{2}$/`; otherwise `unexpected`. No calendar-validity check in the web.

## Decisions

- C1 (Q1): Scope is one server-only adapter `lib/api/get-today.ts` and one BFF `GET` route over it; page helpers belong to the consuming page stories (first: US-00-25-web in `features/goals`).
- C2 (Q2): No `requests/`, query key or TanStack hook; the first client consumer (US-04-04-web) adds them.
- C3 (Q3): `200` body shape check = three `YYYY-MM-DD` pattern matches; anything else → BFF `500 { code: 'unexpected' }`.

## Assumptions

- None.

## Out of scope

- Any page, component, en/uk string, or page helper (`requireToday`) — consuming stories (US-00-25-web, US-04-04/06/07/11-web).
- Browser request and TanStack query for the route — first client consumer.
- The week of a given date (`GET /weeks/of`) — US-04-13-web.
- A new web feature or module-map row.

## Needs an ADR

- None.

## Spec checklist

- BFF route path under `app/api/` and its `GET` handler: adapter → `bffErrorResponse` on failure, `200` with `Cache-Control: no-store`, `catch` → `unexpected`; no `withSameOrigin`, no `X-Client-Ip`.
- Response shape to the browser: `{ today, weekStart, weekEnd }` passed through unchanged (no computation).
- Adapter `lib/api/get-today.ts`: `import 'server-only'`, `getLiveAccessToken`, Bearer, `cache: 'no-store'`, timeout, path `satisfies GetTodayData['url']`, expected `401 session_invalid|session_expired`, `YYYY-MM-DD` shape check (C3), returns `Result<T>`, never throws; exported for server pages.
- Error mapping: `session_missing`, `session_expired`, `session_invalid` → `401`; NestJS `500`, other status, timeout, malformed `200` → `500 unexpected`; no NestJS body forwarded.
- Session: a GET may renew the access token but never ends the session or sets a cookie (AC-3).
- AC → test matrix: adapter unit spec; route unit spec; route `*.int-spec.ts` for AC-3 (session row kept, no `Set-Cookie`); `server-only.spec.ts` guard passes.
- No UI, no en/uk keys.

## Story changes

Edits to story.md, applied after confirmation:

- AC-2 changed to: Given a page rendered on the server that needs today, when it reads it, then it calls the same server-only `lib/api` adapter the route uses and gets the same answer, with no request from the browser; this story delivers the adapter, and the pages that consume it (Create and Edit Goal in US-00-25-web, then the Contributions stories) add their own page-side read. _(D-04-16, ADR-014 → Web)_
- Notes: add "No page helper, browser request or TanStack query here: the consuming stories add them (C1, C2)."
