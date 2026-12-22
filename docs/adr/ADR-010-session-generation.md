# ADR-010 — Session generation and revocation

- **Status:** Accepted (2026-11-13)
- **Amended in part (2026-11-15) by D-01-24 (US-01-04-api):** a session past its absolute or
  idle limit is `401 session_expired` from the guard and refresh; the BFF treats it like
  `session_invalid`. Refresh rotation relies on the invariant that every `sessionGeneration` bump
  revokes the user's open sessions in the same transaction.
- **Amended (2026-12-22, owner):** Change Password keeps the caller signed in, see Amendment.
- **Deciders:** project owner
- **Related:** EPIC-01 §6.2, §6.3, §7.6, §9.1; BRD BR-003 (one session, 30-day absolute, 7-day
  idle, reset revokes all); SES-01, SES-04, SES-05; D-01-03; AGENTS.md §3.3–3.4 (BFF holds
  tokens, separate `app` / `bff` schemas); ADR-005 (IDs), ADR-006 (time); web-patterns §11 (BFF
  session store); EPIC-01 backlog Open questions (first needed by US-01-01-api; later
  US-01-04/05/10/16/17-api)

## Context

One active session per user (SES-01): a new sign-in, and a password reset, must make every earlier
access and refresh credential useless at once, on every device. NestJS cannot touch the BFF's
`bff.session` rows (separate schema and credentials), and a stale BFF row may survive for a while.
So NestJS itself must refuse old credentials on every protected operation (§6.3), and two sign-ins
at the same moment must still leave exactly one valid session.

## Options

|       | Option                                                                | For                                                                    | Against                                                  |
| ----- | --------------------------------------------------------------------- | ---------------------------------------------------------------------- | -------------------------------------------------------- |
| **A** | Per-user `sessionGeneration` + `auth_session` rows; guard checks both | Immediate revocation; one bump revokes all; row lock serializes logins | One indexed read per protected request                   |
| **B** | Stateless JWT only, short TTL                                         | No read per request                                                    | Old access tokens stay valid until expiry: breaks SES-01 |
| **C** | `auth_session` rows only, revoke by updating every earlier row        | No generation column                                                   | Concurrent logins need extra locking to keep one session |

## Decision

**Option A.**

- **Data (`app` schema, `identity` module):**
  - the account gets `sessionGeneration` (integer, starts at 0);
  - `auth_session` rows: `id` (ADR-005), `userId`, `generation`, `refreshTokenHash` (SHA-256 of a
    random 32-byte opaque token; the token itself is never stored), `createdAt`,
    `absoluteExpiresAt`, `lastActivityAt`, `revokedAt` (instants per ADR-006).
- **Sign-in** (one transaction): `UPDATE … SET sessionGeneration = sessionGeneration + 1 …
RETURNING` (the row lock serializes concurrent sign-ins of one user), mark the user's open
  sessions `revokedAt = now`, insert the new `auth_session` with the new generation, issue the
  credentials. Password reset (US-01-10-api) bumps the generation the same way.
- **Access credential:** a JWT signed by NestJS (HS256, secret ≥ 32 bytes from validated
  configuration) with claims `sub` (user id), `sid` (session id), `gen`, `iat`, `exp`; lifetime
  from `JWT_ACCESS_TTL_SECONDS` (default 15 min, US-01-01-api C3; _key name corrected 2026-12-21
  to the delivered one, `apps/api/.env.example`_). The JWT library is chosen in the first
  story's plan.
- **Guard** (exposed through the `identity` contract, AGENTS.md §3.6): verify the signature and
  `exp`, then one query: the session `sid` exists, is not revoked, has `generation = gen`, and the
  user's current `sessionGeneration = gen`. Any failure → `401 session_invalid` (ADR-008). The
  absolute and idle limits are added to this check by US-01-04-api.
- **Refresh** (US-01-04-api): look up by `refreshTokenHash`, apply the same generation check,
  rotate the token, never extend `absoluteExpiresAt`.
- **BFF:** on `401 session_invalid` the BFF ends its local session (`GET /api/session/clear`,
  web-patterns §11); NestJS never relies on the BFF to revoke anything.
- Old `auth_session` rows are kept (revoked) for now; cleanup is a later operational task.

## Consequences

- US-01-01-api adds the column, the table, the sign-in transaction and the guard (tested on a
  test-only protected route until US-01-13-api uses it).
- US-01-04-api (refresh, lifetime), US-01-05-api (logout revokes the current row),
  US-01-10-api (reset bumps the generation) and the Google stories build on this without new
  mechanisms.
- Every protected request costs one indexed read; acceptable at MVP scale (20–100 users).

## Amendment (2026-12-22, owner) — Change Password keeps the caller's session

BRD FR-010 (EPIC-09 SET-15, SET-AC-14): after a password change the current session stays active
and all other sessions are revoked. Change Password therefore runs as sign-in does, in one
transaction: bump `sessionGeneration`, mark the user's open sessions `revokedAt = now`, insert a new
`auth_session` with the new generation and issue its credentials to the caller. The BFF stores them
in the caller's session row in the same request; every other session fails the guard at once. The
invariant that every bump revokes the user's open sessions in the same transaction holds.
