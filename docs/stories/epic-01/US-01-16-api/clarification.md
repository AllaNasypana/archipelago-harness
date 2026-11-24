---
artifact_type: clarification
story: US-01-16-api
layer: api
version: 3
status: APPROVED
interview: done
updated_at: 2026-11-23T19:20:44Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-01/US-01-16-api/story.md, version: 2 }
  - { path: docs/stories/epic-01/decisions.md, version: 29 }
  - { path: docs/epics/EPIC-01_Authentication_and_User_Onboarding.md, commit: db980bbea522 }
  - { path: docs/product/archipelago-business-requirements.md, commit: db980bbea522 }
  - { path: docs/product/Archipelago_PRD_v1.2.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-002-google-sign-in.md, commit: e7e72ecfe7d7 }
  - { path: docs/adr/ADR-008-api-error-format.md, commit: 67528c7c4569 }
  - { path: docs/adr/ADR-010-session-generation.md, commit: 67528c7c4569 }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/api/AGENTS.md, commit: 0fd0c70ac820 }
  - { path: apps/api/docs/api-patterns.md, commit: f595312fc8e5 }
---

# US-01-16-api — Clarification

## Hypothesis

A public NestJS endpoint takes the Google authorization code (plus PKCE verifier, nonce, timezone
and locale) from the BFF, exchanges it with Google, validates the ID token, and either signs in
the account already linked to that Google `sub` or registers a new Verified, password-less
account through the registration workflow, returning normal credentials and `isNewAccount`; the
open points are ADR-002's approval and the choices it left open, plus edge rules the documents
leave unsaid.

## Questions

### Q1 [dependencies] — ADR-002 acceptance

- **Status:** answered
- **Question:** Is ADR-002 (OIDC code flow with PKCE through the BFF, NestJS exchanges the code
  and validates the ID token, `external_identities` table) accepted as written, with its open
  options settled in this interview?
- **Why it matters:** D-01-08 and the backlog Open questions: the spec cannot be approved while
  ADR-002 is `Proposed`. Only the owner changes an ADR's status.
- **Recommended:** Accept it; the owner sets `Status: Accepted` and commits the ADR before
  SPECIFICATION.
- **Answer:** "Прийняти (Recommended)"
- **Decision:** ADR-002 is accepted as written; its open options are settled here (Q2, Q6). The
  owner sets `Status: Accepted` in the ADR and commits it; until that commit the spec cannot be
  approved (D-01-08).

### Q2 [dependencies] — Library for the code exchange and ID-token check

- **Status:** answered
- **Question:** `openid-client`, `google-auth-library`, or no new dependency (`jose`, already in
  `apps/api`, verifies the ID token against Google's JWKS; the code exchange is one `fetch` POST)?
- **Why it matters:** ADR-002 leaves it open; AGENTS.md §5 "add dependencies only when there is a
  demonstrated need".
- **Recommended:** `jose` + `fetch`: no new dependency.
- **Answer:** "jose + fetch (Recommended)"
- **Decision:** No new dependency. The code exchange is a `fetch` POST to Google's token endpoint
  (with `code_verifier`, client id and secret); the ID token is verified with `jose`
  (`createRemoteJWKSet` on Google's JWKS, `jwtVerify` with `issuer` and `audience`; `exp` by jose;
  `nonce` compared by our code). Both sit behind one port in `identity/application` with a
  `jose`/`fetch` adapter in `infrastructure`, so integration tests use a fake provider (ADR-002
  Consequences).

### Q3 [rules] — Known `sub` whose Google email is now unverified

- **Status:** open (blocking)
- **Question:** A Google identity already linked by `sub` comes back with
  `email_verified = false`: sign in (the person is identified by `sub`), or refuse with the generic
  failure as story AC-3 now reads?
- **Why it matters:** BR-033 requires `email_verified` "for creating or linking" only and makes
  `sub` the identifier after linking (GOOG-05); story AC-3 lists `email_verified` false without
  distinguishing. A sign-in creates and links nothing.
- **Recommended:** Sign in by `sub` (BR-033 wins over the story by precedence); `email_verified`
  is checked only before creating (and linking, US-01-17-api). AC-3 is reworded.
- **Answer:** "Впускати за sub (Recommended)"
- **Decision:** A known `sub` signs in whatever `email_verified` says; `email_verified = true` is
  required only before creating an account here (and before linking in US-01-17-api). The stored
  email is not touched by a sign-in (GOOG-05). AC-3 is reworded (Story changes).

### Q4 [nfr] — Rate limit policy for the Google callback

- **Status:** open (blocking)
- **Question:** Which throttle guards the Google endpoint (GOOG-06 "rate limiting also applies to
  the Google callback")?
- **Why it matters:** api-patterns §9: a new use case adds a policy, not a mechanism. Before the
  code is exchanged there is no trusted email or `sub`, so no account key exists (as for
  registration, US-01-03-api C6).
- **Recommended:** A new client-scope-only policy `google_sign_in` (`GOOGLE_SIGN_IN_*` config,
  defaults as registration: 10 free failures per client, same waits); every generic failure
  counts, a success clears the client counter, other errors release.
- **Answer:** "Нова політика лише по клієнту (Recommended)"
- **Decision:** New policy `google_sign_in`, `client` scope only (`GOOGLE_SIGN_IN_*` config,
  defaults as registration: 10 free failures per client, the registration waits). The reservation
  is taken before the code exchange; every generic failure keeps it, a success calls
  `clearAfterSuccess` in the success transaction, any other error calls `release`. A refusal is
  `429 rate_limited` with `Retry-After` (api-patterns §9).

### Q5 [nfr] — Google configuration missing at startup

- **Status:** open
- **Question:** Are `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` required at startup (the api
  fails fast without them, like `THROTTLE_KEY_SECRET`), or optional (the endpoint answers the
  generic failure while they are unset)?
- **Why it matters:** api-patterns §2 fails fast on bad config; but required values mean every
  local `.env` and CI needs (placeholder) values before the Google OAuth client exists (epic §9.8,
  owner: user).
- **Recommended:** Required, fail fast; `.env.example` and CI get placeholders; tests use a fake
  provider, so no real Google client is needed to develop or test.
- **Answer:** "Обов'язкові, fail fast (Recommended)"
- **Decision:** `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` are required and validated in
  `identity-config.ts`; a missing one aborts startup with a message naming the variable only (never
  the value). `.env.example` and CI get placeholders; tests use a fake provider.

### Q6 [rules] — Who owns the redirect URI

- **Status:** open
- **Question:** The token exchange must send the exact `redirect_uri` used at Google. Does NestJS
  take it from the BFF request (ADR-002 lists `redirectUri` among the values sent), or hold its own
  `GOOGLE_REDIRECT_URI` and ignore the caller?
- **Why it matters:** Epic §7.13 "exact redirect URI allowlist"; a caller-chosen value would let a
  forged request steer the exchange. ADR-002 leaves DTOs to OpenAPI.
- **Recommended:** NestJS holds `GOOGLE_REDIRECT_URI` (required, an absolute `https` URL, or
  `http://localhost`), and the request carries no redirect URI; the BFF keeps its own copy for the
  authorization request. Both are set from the same value per environment.
- **Answer:** "У конфігу NestJS (Recommended)"
- **Decision:** NestJS reads `GOOGLE_REDIRECT_URI` (required; absolute `https` URL, or `http` on
  `localhost`) and uses it in the token exchange; the request DTO has no redirect URI. The BFF's
  `GOOGLE_REDIRECT_URI` (US-01-11-web) is set to the same value per environment.

### Q7 [rules] — Answered from the repo

- **Status:** answered-from-repo
- **Answer:**
  - Resolution order (BR-033, UF-08 step 4): known `(provider = google, sub)` → sign in; else an
    account with the same normalized email (D-01-15) → generic failure here, linked by
    US-01-17-api (story Notes); else `email_verified = true` → create; else generic failure.
  - Create (GOOG-03, REG-03, BR-001): through `workflows/registration` in one Unit of Work: User
    (email from the ID token, `emailNormalized`, `emailVerifiedAt = now`, `passwordHash` null,
    `termsAcceptedAt = now`, timezone validated with the UTC fallback of REG-05), personal
    Workspace, OWNER Membership, the Google identity row and the `UserRegistered` outbox event.
    `passwordHash` is already nullable (`schema.prisma`).
  - No verification email: the existing `IssueVerificationEmail` already returns without sending
    for a Verified account, so `UserRegistered` needs no `emailVerified` flag (ADR-002 §5 is
    satisfied by current code).
  - Full Name (GOOG-03, A10, D-01-17 `full_name`): `name`, else given + family name, else the email
    local part, else the whole email; each candidate trimmed and cut to 100 UTF-16 units, and a
    candidate shorter than 2 after trimming counts as absent, so the result always meets BR-006.
  - Identity data (ADR-002 §4, BR-033): new `app.external_identities` (`user_id`, `provider`,
    `subject`, `email_at_link`, `linked_at`), unique `(provider, subject)` and `(user_id,
provider)`; Google tokens and the code are never stored or logged (GOOG-AC-10, AGENTS.md §7).
  - Session (GOOG-06, SES-01, ADR-010): sign-in and creation return the same credentials as
    email sign-in / registration (`SignInResponseDto` fields) plus `isNewAccount`; a sign-in bumps
    `session_generation` and revokes open sessions exactly as `SignIn` does.
  - Request (ADR-002 §2–3): `code`, `codeVerifier`, `nonce`, `timeZone`, `locale`; client key from
    `X-Client-Ip` (D-01-16, api-patterns §9).
  - ID token checks (ADR-002 §3, epic §7.13): signature by Google JWKS, `iss` in
    `https://accounts.google.com` / `accounts.google.com`, `aud` = client id, `exp`, `nonce` equal
    to the request's.
- **Decision:** Taken as given unless the human vetoes.

## Decisions

- C1 (Q1): ADR-002 accepted as written; the owner commits `Status: Accepted` before SPECIFICATION.
- C2 (Q2): `jose` + `fetch` behind an identity port; no new dependency.
- C3 (Q3): A known `sub` signs in regardless of `email_verified`; it is required only to create
  (and to link, US-01-17-api).
- C4 (Q4): New client-only throttle policy `google_sign_in` (`GOOGLE_SIGN_IN_*`, registration
  defaults); generic failures count, success clears.
- C5 (Q5): `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` required at startup (fail fast).
- C6 (Q6): `GOOGLE_REDIRECT_URI` is NestJS config; the request carries none.
- No new epic decision: C3 restates BR-033; the rest are local to this story or settled by ADR-002.

## Assumptions

- A1: The generic failure is one `401` with one code (e.g. `google_sign_in_failed`, final name in
  the spec per ADR-008), identical for every cause in AC-3 and for an existing email with no link.
- A2: Two concurrent first sign-ins with one new `sub`: the unique `(provider, subject)` /
  `emailNormalized` lets exactly one create; the other gets the generic failure, and a retry signs
  in by `sub`.
- A3: A Google outage or a token endpoint error is the same generic failure (GOOG-07), counted by
  the throttle; a network timeout is bounded by a short `fetch` timeout set in the spec.

## Out of scope

- Linking to an existing account with the same email (US-01-17-api, GOOG-04); here that case
  returns the generic failure and creates nothing (story Notes).
- The BFF start/callback routes, flow cookie and redirects (US-01-11-web).
- Deletion re-authentication (`intent=reauth`, GOOG-08, EPIC-09).

## Needs an ADR

- None new. ADR-002 is accepted (Q1); its status change is the owner's commit before the spec is
  approved (D-01-08).

## Spec checklist

- Endpoint: public `POST /api/v1/auth/google/…` (path, operationId in the spec), DTO `code`,
  `codeVerifier`, `nonce` (bounds), `timeZone`, `locale`; extras → `400`; OpenAPI + regenerated
  client.
- Outcomes: `200` credentials + `isNewAccount`; one generic `401` code (A1); `400
validation_failed`; `429 rate_limited` + `Retry-After`; `500`.
- Port `GoogleIdentityProvider` (exchange code → verified claims) with the `jose`/`fetch` adapter;
  claim checks (C2, Q7); timeout (A3).
- Resolution per BR-033 (Q7, C3); existing email without link → generic failure.
- Creation through `workflows/registration` in one Unit of Work (Q7), Full Name rule, no
  verification email.
- Sign-in: generation bump and session revocation as `SignIn` (ADR-010).
- Prisma migration: `app.external_identities` with its unique indexes.
- Config: `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI`, `GOOGLE_SIGN_IN_*`;
  startup validation; `.env.example`.
- Throttle `google_sign_in` (C4): reserve before the exchange, clear on success, release on other
  errors.
- Logging: `userId` only; never the code, tokens, nonce or verifier.
- Tests: unit (claim checks, Full Name, resolution, config), int with a fake provider (create
  atomicity, sign-in revocation, existing email, concurrency A2, throttle), e2e (HTTP contract,
  OpenAPI drift).

## Story changes

- AC-1 → Given a valid authorization result for a Google identity already known by its subject,
  then the user is signed in whatever `email_verified` says and earlier sessions are revoked.
  _(GOOG-AC-04, GOOG-AC-09, GOOG-05, SES-01, BR-033, C3)_
- AC-3 → Given an unknown identity with `email_verified` false, an unknown identity whose email
  already belongs to an account, an ID token failing signature, `iss`, `aud`, `exp` or `nonce`
  checks, or a failed code exchange, then nothing is created or linked and one generic failure
  outcome is returned. _(GOOG-AC-08, §7.13, BR-033)_
- AC-4 → Given repeated failed attempts from one client, then the `google_sign_in` client throttle
  refuses with `rate_limited`; a success clears it. _(GOOG-AC-09, GOOG-06, C4)_
- AC-2, AC-5 unchanged.
- Notes: replace "Needs ADR-002 `Accepted` before SPECIFICATION is approved (D-01-08)." with
  "ADR-002 accepted (C1); OIDC via `jose` + `fetch` (C2); Google config required at startup, the
  redirect URI is NestJS config (C5, C6)."
