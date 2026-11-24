---
artifact_type: clarification
story: US-01-13-api
layer: api
version: 1
status: APPROVED
interview: done
updated_at: 2026-11-14T19:02:22Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-01/US-01-13-api/story.md, version: 2 }
  - { path: docs/stories/epic-01/decisions.md, version: 11 }
  - { path: docs/epics/EPIC-01_Authentication_and_User_Onboarding.md, commit: db980bbea522 }
  - { path: docs/product/archipelago-business-requirements.md, commit: db980bbea522 }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/api/AGENTS.md, commit: 0fd0c70ac820 }
  - { path: apps/api/docs/api-patterns.md, commit: 3c82d73c5bdb }
---

# US-01-13-api — Clarification

## Hypothesis

The first protected read endpoint: given a current session, return the caller's own Full Name,
email and email status, so the app shell (US-00-04-web) and the Unverified banner (US-01-07-web)
can show them; the hard part is that `app.users` does not store a Full Name yet.

## Questions

### Q1 [data] — Where the Full Name comes from

- **Status:** answered
- **Question:** `app.users` has no Full Name column; registration (US-01-03-api), which collects
  it, comes later in the backlog. Does this story add the column?
- **Why it matters:** AC-1 cannot return a value nothing stores. Decides the migration, the
  backfill of existing rows, test fixtures, and what US-01-03-api inherits.
- **Recommended:** This story adds `full_name text NOT NULL` to `app.users` in an additive
  migration; existing rows (local and test data only) get the email local part, the same fallback
  GOOG-03 uses. US-01-03-api then writes it with BR-006 validation; this story validates nothing.
- **Answer:** "так"
- **Decision:** C1 — this story adds `users.full_name text NOT NULL` (additive migration, existing
  rows backfilled with the email local part); US-01-03-api writes and validates it.

### Q2 [response] — Route and response shape

- **Status:** answered
- **Question:** Which route and which fields does the response carry?
- **Why it matters:** The contract three web stories consume (US-00-04-web, US-01-07-web,
  US-01-08-web); OpenAPI and the generated client.
- **Recommended:** `GET /api/v1/account` → `200 { fullName, email, emailVerified: boolean }`; no
  user id (the BFF does not need it), no other profile fields.
- **Answer:** "/account + boolean (Recommended)"
- **Decision:** C2 — `GET /api/v1/account` → `200 { fullName, email, emailVerified: boolean }`.

### Q3 [nfr] — Caching of the response

- **Status:** answered
- **Question:** Should the response forbid caching (`Cache-Control: no-store`)?
- **Why it matters:** The body is personal data behind a bearer token; a shared or browser cache
  must not keep it.
- **Recommended:** Yes, `Cache-Control: no-store` on the 200.
- **Answer:** "так"
- **Decision:** C3 — the `200` carries `Cache-Control: no-store`.

### Q4 [errors] — Unauthenticated and revoked sessions

- **Status:** answered-from-repo
- **Answer:** `SessionGuard` turns any credential failure (missing, invalid, expired, revoked,
  older generation) into `401 session_invalid` (api-patterns §8, ADR-008, ADR-010).
- **Decision:** The endpoint uses `@UseGuards(SessionGuard)` and has no other error response
  besides the pipeline's (§7).

### Q5 [authz] — Only the caller's own account (AC-4)

- **Status:** answered-from-repo
- **Answer:** The caller comes only from `@CurrentPrincipal()` (`userId` from the verified token,
  api-patterns §8). The route has no path parameter; the global `ValidationPipe` rejects
  unknown body/query input per §7.
- **Decision:** The account is loaded by `principal.userId` only; no request identifier is read.

### Q6 [rules] — Unverified users (AC-3)

- **Status:** answered-from-repo
- **Answer:** Unverified accounts have unrestricted MVP access (EV-AC-02, LOGIN-03).
- **Decision:** No verification check; `emailVerified` is derived from `email_verified_at` being
  set.

### Q7 [data] — Which email form is returned

- **Status:** answered-from-repo
- **Answer:** `email` is stored trimmed, as entered, for display; `emailNormalized` is for lookup
  (D-01-15).
- **Decision:** The response returns `email`, never `emailNormalized`.

### Q8 [rules] — Transaction and logging

- **Status:** answered-from-repo
- **Answer:** Reads outside a write go through a short `UnitOfWork.run` (api-patterns §1). Logs
  never carry email or name (AGENTS.md §7); 4xx are not logged (§7).
- **Decision:** One read in a short Unit of Work; no log line on success.

### Q9 [scope] — Other profile fields

- **Status:** answered-from-repo
- **Answer:** Timezone, language, password presence (GOOG-08) belong to the EPIC-09 Account and
  Settings pages; resend eligibility belongs to US-01-14-api (backlog).
- **Decision:** Not in this response; the owning stories add them.

## Decisions

- C1 (Q1): `app.users.full_name text NOT NULL` is added here by an additive migration; existing
  rows get the email local part; no validation here (BR-006 belongs to US-01-03-api).
- D-01-17 (Q1): recorded in the epic's decisions.md — registration (US-01-03-api) and Google
  sign-up (US-01-16-api) write this column.
- C2 (Q2): `GET /api/v1/account` → `200 { fullName, email, emailVerified: boolean }`; no user id,
  no other fields.
- C3 (Q3): the `200` carries `Cache-Control: no-store`.
- C4 (Q4–Q8, from the repo): `SessionGuard` + `@CurrentPrincipal()`; any credential failure is
  `401 session_invalid`; the account is read by `principal.userId` only, in a short Unit of Work;
  no verification check; `email` as stored (not normalized); no log on success.

## Assumptions

- A1 (Q5): a valid session whose user row is missing cannot occur today (sessions reference users;
  no account deletion before EPIC-09); if it does, the answer is `401 session_invalid`, not `404`.
- A2 (Q1): the backfill touches only local and test data; a production deploy runs the migration on
  an empty or reviewed `users` table (AGENTS.md §7 migration review).

## Out of scope

- Editing the Full Name (EPIC-09 Account page).
- Timezone, language, password presence, resend eligibility (Q9).

## Needs an ADR

- None.

## Spec checklist

- Endpoint `GET /api/v1/account`, `SessionGuard`, `@CurrentPrincipal()`; OpenAPI response DTO
  `{ fullName, email, emailVerified }`, regenerated client and the drift test (§7).
- `200` with `Cache-Control: no-store`; `401 session_invalid` for missing, invalid, expired,
  revoked and older-generation credentials (AC-2, SES-AC-08).
- Identity application read (use case + `AccountRepository` method) by `userId` in a short
  `UnitOfWork.run`; `emailVerified = email_verified_at IS NOT NULL`.
- Prisma: `User.fullName` `@map("full_name")`, migration adding `full_name text NOT NULL` with the
  email-local-part backfill; fixtures and every user-creating test helper set it.
- AC-3: an Unverified user gets `200` with `emailVerified: false`.
- AC-4: two users; each token returns only its own account; query/body identifiers have no effect.
- Tests: unit (use case with fakes), integration (repository read, migration backfill), e2e
  (HTTP contract, 401 cases, headers, OpenAPI drift).
- No log on success; no email or name in any log.

## Story changes

- AC-1 changed to: Given a valid session, when `GET /api/v1/account` is called, then `200` returns
  `{ fullName, email, emailVerified }` of the caller with `Cache-Control: no-store`. _(FR-045,
  EV-05, EV-AC-09)_
- AC-5 added: Given existing users, when the migration runs, then each gets a Full Name (the email
  local part) and the column is required. _(C1)_
- Notes: add "Adds `users.full_name` (C1); US-01-03-api writes and validates it (BR-006)."
- Out of scope added: editing the Full Name (EPIC-09); timezone, language, password presence and
  resend eligibility (owning stories).
