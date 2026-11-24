---
id: US-01-16-api
epic: EPIC-01
layer: api
title: Sign in or register with Google
risk: high
depends_on: null
brd_refs: [FR-047, BR-033, BR-001, BR-003, NFR-001, NFR-004]
epic_refs: [GOOG-AC-02, GOOG-AC-03, GOOG-AC-04, GOOG-AC-08, GOOG-AC-09, GOOG-AC-10]
version: 2
---

# US-01-16-api — Sign in or register with Google

**As** a visitor with a Google account **I want** to sign in or register with it **so that** I do
not need a password.

- **AC-1** Given a valid authorization result for a Google identity already known by its subject,
  then the user is signed in whatever `email_verified` says and earlier sessions are revoked.
  _(GOOG-AC-04, GOOG-AC-09, GOOG-05, SES-01, BR-033, C3)_
- **AC-2** Given an unknown identity with `email_verified` and no account with that email, then
  User (Verified, no password, Full Name per GOOG-03, consent time, timezone), Workspace, OWNER
  Membership, Google identity and outbox event are committed atomically, no verification email is
  sent, and the outcome marks a new account. _(GOOG-AC-02, GOOG-AC-03, BR-001)_
- **AC-3** Given an unknown identity with `email_verified` false, an unknown identity whose email
  already belongs to an account, an ID token failing signature, `iss`, `aud`, `exp` or `nonce`
  checks, or a failed code exchange, then nothing is created or linked and one generic failure
  outcome is returned. _(GOOG-AC-08, §7.13, BR-033)_
- **AC-4** Given repeated failed attempts from one client, then the `google_sign_in` client
  throttle refuses with `rate_limited`; a success clears it. _(GOOG-AC-09, GOOG-06, C4)_
- **AC-5** Given the flow, then the Google code and ID, access and refresh tokens are never stored
  or logged. _(GOOG-AC-10, NFR-004)_

Notes: module `identity` plus `workflows/registration` of US-01-03-api (one Unit of Work);
credentials as in US-01-01-api; throttling from US-01-12-api. ADR-002 accepted (C1); OIDC via `jose` +
`fetch` (C2); Google config required at startup, the redirect URI is NestJS config (C5, C6). An existing account with the same email is linked in
US-01-17-api; until then that case returns the generic failure and never creates a second account.
