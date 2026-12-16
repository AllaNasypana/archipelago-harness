---
artifact_type: clarification
story: US-00-35-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-16T09:09:59Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-00/US-00-35-web/story.md, version: 2 }
---

# US-00-35-web — Clarification

## Questions

### Q1 [acceptance] — Setup of two existing specs

- **Status:** answered
- **Question:** May TEST_FIRST change only the setup of `session/clear/route.int-spec.ts` (its
  `origin` constant reads `process.env.APP_ORIGIN`) and `google/start/route.spec.ts` (stubs
  `APP_ORIGIN`), while every expected path, query, status and header stays as it is?
- **Why it matters:** Both specs fail after the change without it, and the stage contract forbids
  changing what a test expects.
- **Recommended:** Yes, as technical setup repairs listed in `tests.md` (precedent: commit
  `8d1d39e`), with AC-4 reworded to say so.
- **Answer:** "Yes, setup only (Recommended)" (option picked)
- **Decision:** TEST_FIRST changes only the setup of these two specs (request origin and `APP_ORIGIN` equal);
  no expected path, query, status or header changes; both are listed in `tests.md`.

### Q2 [scope] — How the deferred live check is run

- **Status:** answered
- **Question:** The repository has no Caddy or production compose configuration. How is the
  deferred "behind the reverse proxy" row of the epic's verification pass run?
- **Why it matters:** The row needs steps and evidence the pass can produce.
- **Recommended:** `next build` + `next start` on port 3000 with a different `APP_ORIGIN`, then
  `curl` the session clear and a Google start that cannot begin; evidence: `location` starts with
  `APP_ORIGIN`. The check behind the real Caddy stays with the first production deployment.
- **Answer:** "next start + curl (Recommended)" (option picked)
- **Decision:** The deferred row runs `next start` on port 3000 with a different `APP_ORIGIN` and checks
  `location` with `curl`; the check behind the real Caddy belongs to the first production deployment.

### Q3 [bff] — Helper or inline

- **Status:** answered
- **Question:** One small helper for the three handlers, or `new URL(path,
  parseAppOrigin(process.env))` inline at each site?
- **Why it matters:** File roles and DRY; a helper gets its own unit test.
- **Recommended:** One helper in `lib/auth/app-origin.ts` beside `parseAppOrigin`.
- **Answer:** "One shared helper (Recommended)" (option picked)
- **Decision:** One helper in `lib/auth/app-origin.ts` beside `parseAppOrigin`, with its own unit test, used
  by the three handlers.

## Decisions

- C1 (Q1): the session-clear int spec and the Google start unit spec get a setup repair only.
- C2 (Q2): the live check is `next start` + `curl` in the epic's verification pass.
- C3 (Q3): one shared redirect helper in `lib/auth/app-origin.ts`.

## Assumptions

- None.

## Out of scope

- The redirects of `src/proxy.ts` and `redirect-by-session.ts` (D-06-21).
- Any change of what a path or query contains.
- A check behind the real Caddy: first production deployment, not this epic's pass.

## Needs an ADR

- None.

## Spec checklist

- The helper: name, signature, reads `APP_ORIGIN` through `parseAppOrigin` per request, no
  fallback to `request.url`.
- Each of the three handlers: every outcome with its path, query, status (Google 302, session
  clear 307) and headers, unchanged except for the origin.
- The Google start success redirect stays the absolute Google URL.
- Tests with a request origin different from `APP_ORIGIN` for every handler; the two setup repairs.
- The callback still logs nothing (NFR-004).
- The deferred manual row: exact commands and the expected `location`.

## Story changes

Edits to story.md, applied after the human's confirmation:

- AC-4 changed to: Given a request whose URL origin equals the application origin, then every
  outcome of the three handlers redirects with the same path, query, status and headers as today,
  and the existing tests of the three handlers pass with those expectations unchanged; only the
  setup of the session-clear integration spec and the Google start unit spec may change, to make
  the request origin and `APP_ORIGIN` equal.
- Notes, live check changed to: `next start` on port 3000 with a different `APP_ORIGIN` and `curl`
  is a deferred manual row for the epic's verification pass; the check behind the real reverse
  proxy belongs to the first production deployment.
