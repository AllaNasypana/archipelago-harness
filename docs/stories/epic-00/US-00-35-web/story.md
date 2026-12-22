---
id: US-00-35-web
epic: EPIC-00
layer: web
title: Redirect sign-in and session-clear to the application origin
risk: high
depends_on: null
brd_refs: [FR-003, FR-047, NFR-001]
epic_refs: [D-06-21, EPIC-01 GOOG-AC-04, EPIC-01 GOOG-AC-08, EPIC-01 SES-AC-09]
version: 2
---

# US-00-35-web — Redirect sign-in and session-clear to the application origin

**As** a user of the deployed application behind its reverse proxy **I want** every redirect of
Google sign-in and of the session clear to stay on the application's own address **so that**
signing in or ending a session never sends me to an internal host such as `localhost:3000`.

- **AC-1** Given a Google callback request whose URL origin differs from the configured
  application origin, when the flow succeeds (new account, known account, a safe return path) or
  fails (any failure, rate limited), then the response redirects to the same path and query as
  today on the application origin, with the same status and the same no-store and no-referrer
  headers. _(D-06-21; ADR-002 §2; FR-047; GOOG-AC-04, GOOG-AC-08)_
- **AC-2** Given a Google start request whose URL origin differs from the application origin,
  when the flow cannot begin, then the redirect to the starting page with its error flag is on
  the application origin; when it begins, the redirect to Google is unchanged. _(D-06-21;
  ADR-002 §2; GOOG-AC-08)_
- **AC-3** Given a session-clear request whose URL origin differs from the application origin,
  when it ends in Dashboard, Login or Session Expired with its reason and safe return path, then
  the redirect is on the application origin with the same path, query and status as today.
  _(D-06-21; ADR-010 BFF; FR-003; SES-AC-09)_
- **AC-4** Given a request whose URL origin equals the application origin, then every outcome of
  the three handlers redirects with the same path, query, status and headers as today, and the
  existing tests of the three handlers pass with those expectations unchanged; only the setup of
  the session-clear integration spec and the Google start unit spec may change, to make the
  request origin and `APP_ORIGIN` equal. _(D-06-21)_

UI: no visible change. Strings: none.

Notes: found by a code review (orchestrator, 2026-12-16), read in the Next.js 16.4.5 source and
not reproduced behind Caddy: `next start` builds `request.url` from its own hostname and port, so
an absolute redirect built from it points to `localhost:3000` in production. The three sites:
`app/api/auth/google/callback/route.ts:20`, `app/api/session/clear/route.ts:18`,
`app/api/auth/google/start/route.ts:35` (failure branch only). Direction for SPECIFICATION to
settle: build the URL on `parseAppOrigin(process.env)` (`lib/auth/app-origin.ts`, already used
by `withSameOrigin`); tests use a request URL whose origin differs from `APP_ORIGIN`. Out of
scope: the redirects of `src/proxy.ts` and `redirect-by-session.ts` (reported unaffected), any
change of what a path or query contains. `risk: high`: it touches sign-in and session routes
(`story_rules.risk.high_when`, sessions and cookies). Must be accepted before the first
production deployment. The live check is a deferred manual row for the epic's verification pass:
`next start` on port 3000 with a different `APP_ORIGIN`, and `curl`; the check behind the real
reverse proxy belongs to the first production deployment. Foundation story (session plumbing no open epic owns), tracked in the
EPIC-06 backlog; no story depends on it.
