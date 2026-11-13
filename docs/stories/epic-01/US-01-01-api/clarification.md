---
artifact_type: clarification
story: US-01-01-api
layer: api
version: 1
status: APPROVED
interview: done
updated_at: 2026-11-13T13:08:00Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-01/US-01-01-api/story.md, version: 2 }
  - { path: docs/stories/epic-01/decisions.md, version: 9 }
  - { path: docs/epics/EPIC-01_Authentication_and_User_Onboarding.md, commit: db980bbea522 }
  - { path: docs/product/archipelago-business-requirements.md, commit: db980bbea522 }
  - { path: docs/product/Archipelago_PRD_v1.2.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-001-web-testing.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-002-google-sign-in.md, commit: e9c4b124a4ff }
  - { path: docs/adr/ADR-003-react-compiler.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-004-shared-validation-vectors.md, commit: 5c0a4d0d2b9d }
  - { path: docs/adr/ADR-005-id-strategy.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-006-date-time-handling.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-007-logging-format.md, commit: 70980302ed3d }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/api/AGENTS.md, commit: 0fd0c70ac820 }
  - { path: apps/api/docs/api-patterns.md, commit: 0fd0c70ac820 }
---

# US-01-01-api — Clarification

## Hypothesis

The story creates the `identity` user account with an adaptive password hash, a sign-in operation
that returns an access JWT and an opaque refresh credential for a new session while invalidating
every earlier session (one session per user, epic §6.3), and the guard every protected operation
uses to refuse credentials of a replaced session — without revealing whether an email exists.

## Questions

### Q0 [dependencies] — Three ADRs this story needs do not exist

- **Status:** answered
- **Question:** The backlog's Open questions and the story notes name three ADRs that must be
  accepted before this story's spec is approved: API error format (api-patterns §4), password
  hashing algorithm and parameters (AGENTS.md §7, epic §7.2), session versioning / generation
  (epic §6.3, D-01-03). `docs/adr/` has ADR-001…007 and none of them. How to proceed?
- **Why it matters:** Project-wide conventions are not decided in a story (AGENTS.md §5); without
  them the result is `BLOCKED`.
- **Recommended:** Finish the story's own questions now; the clarification ends `BLOCKED` on the
  three ADRs, drafted separately as `Proposed` for the owner.
- **Answer:** "Finish interview, then ADRs (Recommended)"
- **Decision:** C0 — interview continues; result `BLOCKED` until the three ADRs are `Accepted`.

### Q1 [nfr] — Timing of unknown email vs wrong password

- **Status:** answered
- **Question:** An unknown email answers faster than a wrong password (no hash check), which
  reveals the email exists. Run a dummy hash verification for an unknown email so both take the
  same time?
- **Why it matters:** BR-005 / LOGIN-AC-02 forbid revealing account existence; identical body and
  status are not enough if timing differs.
- **Recommended:** Yes: verify the submitted password against a dummy hash made with the same
  algorithm parameters; the test asserts the dummy verification runs, not wall-clock timing
  (flaky).
- **Answer:** "так"
- **Decision:** C1 — unknown email (and an account without a password) runs one password
  verification against a dummy hash with the configured parameters, then returns the same
  invalid-credentials outcome; tested by asserting the verifier is called once in each failing
  path.

### Q2 [scope] — Accounts to sign in with before registration exists

- **Status:** answered
- **Question:** Registration is US-01-03-api, later in the backlog. This story's tests create
  users directly through the identity repository (test fixtures); no seed, no registration
  endpoint here?
- **Recommended:** Yes; integration/e2e tests insert a user with a password hash as a fixture; no
  seed script and no temporary registration endpoint (US-01-03-api owns registration).
- **Answer:** "так"
- **Decision:** C2 — test fixtures create users (with a hash from the real hasher) directly; no
  seed, no registration endpoint in this story.

### Q3 [response] — Access credential lifetime

- **Status:** answered
- **Question:** How long the access JWT lives (the session itself is 30 days / 7 days idle,
  BR-003, owned by US-01-04-api)?
- **Recommended:** 15 minutes, configurable (`JWT_ACCESS_TTL`); every protected operation also
  checks the session generation (epic §6.3), so a replaced session is refused at once regardless
  of the TTL.
- **Answer:** "погоджуюся"
- **Decision:** C3 — access JWT lifetime 15 min by default, from configuration
  (`JWT_ACCESS_TTL`, validated at startup); refusal of replaced sessions does not depend on it.

### Q4 [validation] — Email normalization

- **Status:** answered
- **Question:** Sign-in matches the email case-insensitively (AC-1). Also trim surrounding spaces,
  and store/compare a lowercased email?
- **Recommended:** Store `email` (trimmed, as entered, for display) and `emailNormalized` (trimmed
  - `toLowerCase()`, unique index); sign-in normalizes the input the same way and looks up by
    `emailNormalized`. Allowed email forms stay with D-01-11.
- **Answer:** "так"
- **Decision:** C4 / D-01-15 — two columns, `email` (trimmed, display) and `emailNormalized`
  (trimmed, lowercased, unique); every lookup normalizes the input identically. Binds
  US-01-03-api and the Google stories, so recorded in the epic's decisions.md.

## Decisions

- C0 (Q0): interview finished first; result `BLOCKED` until the three ADRs below are accepted.
- C1 (Q1): unknown email / no password → one dummy-hash verification with the configured
  parameters, same outcome; tested by asserting the verifier call.
- C2 (Q2): users created by test fixtures; no seed, no registration endpoint.
- C3 (Q3): access JWT 15 min default from `JWT_ACCESS_TTL` (validated at startup).
- C4 (Q4) / D-01-15: `email` (trimmed) + unique `emailNormalized` (trimmed, lowercased); every
  lookup normalizes identically.

## Assumptions

- A1: LOGIN-01 — an account without a password (Google-only) answers with the same
  invalid-credentials outcome (answered-from-repo: epic LOGIN-01, BR-005); its Google path is
  US-01-17-api.
- A2: The account table this story creates holds only what sign-in and the session guard need
  (id per ADR-005, `email`, `emailNormalized`, nullable password hash, verification status for
  LOGIN-03, the session generation per the session-versioning ADR, timestamps per ADR-006);
  US-01-03-api adds its own fields (e.g. Full Name) with its migration.
- A3: The protected-operation check this story adds is a reusable NestJS guard in `identity`
  exposed through its contract (AGENTS.md §3.6); its first real consumer is US-01-13-api, so
  here it is tested on a test-only protected route.
- A4: Logs identify users by ID only; password, hash, access and refresh credentials never appear
  in logs (NFR-004, ADR-007).

## Out of scope

- Throttling and slowdown (US-01-12-api), refresh and session lifetime (US-01-04-api),
  Google-only accounts (US-01-17-api), registration (US-01-03-api).
- Logout (US-01-05-api), password reset revocation (US-01-10-api), the BFF side of sign-in
  (US-01-01-web).

## Needs an ADR

- API error format — blocks this story (api-patterns §4, AGENTS.md §5).
- Password hashing algorithm and parameters — blocks this story (AGENTS.md §7, epic §7.2).
- Session versioning / generation — blocks this story (epic §6.3, D-01-03).

## Spec checklist

- Endpoint: sign-in operation (path, method, request DTO with `class-validator` options per
  AGENTS.md §5), response (access JWT, opaque refresh credential, their expiries per ADR-006).
- Errors: one invalid-credentials response for unknown email, wrong password and no-password
  account — format per the API error format ADR; validation errors for a malformed body.
- Domain rules: email normalization (D-01-15); no strength rule at sign-in (PWD-02); Unverified
  may sign in (LOGIN-03); dummy-hash path (C1).
- Session: new generation per sign-in, earlier credentials refused by the guard on protected
  operations (epic §6.3, session-versioning ADR); concurrent sign-ins leave exactly one valid
  session.
- Prisma: `app` schema account table and the refresh-credential storage (hash only), migration.
- Hashing per the password hashing ADR; refresh credential stored as a hash, random, opaque.
- Config: `JWT_ACCESS_TTL` (default 15 min), JWT signing secret — validated at startup.
- Logging: no password, hash or credential (NFR-004, ADR-007).
- Tests: unit (normalization, dummy path), integration (Prisma, generation bump atomic), e2e
  (status codes, identical failure body, old credential refused on the test-only protected
  route).

## Story changes

Edits to story.md, applied after confirmation:

- AC-1 changed to: Given an account with a password, when its email (surrounding spaces and any
  letter case ignored, D-01-15) and the correct password are submitted, then NestJS issues an
  access credential and a refresh credential for a new session. _(FR-002, SES-05)_
- AC-2 changed to: Given an unknown email, a wrong password or an account without a password,
  then the response is the same invalid-credentials outcome, with the same status and body, and
  each runs one password verification (a dummy hash for an unknown email). _(LOGIN-AC-02,
  LOGIN-01, BR-005)_
- Notes: add "Access credential lifetime 15 min by default (`JWT_ACCESS_TTL`, C3). Tests create
  users through fixtures; no registration endpoint here (C2)."
