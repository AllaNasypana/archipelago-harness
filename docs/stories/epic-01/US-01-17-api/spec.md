---
artifact_type: specification
story: US-01-17-api
layer: api
version: 2
status: APPROVED
risk: high
updated_at: 2026-11-23T20:48:17Z
produced_by: spec-writer
inputs:
  - { path: docs/stories/epic-01/US-01-17-api/story.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-17-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-01/decisions.md, version: 29 }
  - { path: docs/stories/epic-01/US-01-16-api/spec.md, version: 4 }
  - { path: docs/epics/EPIC-01_Authentication_and_User_Onboarding.md, commit: db980bbea522 }
  - { path: docs/product/archipelago-business-requirements.md, commit: db980bbea522 }
  - { path: docs/product/Archipelago_PRD_v1.2.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-001-web-testing.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-002-google-sign-in.md, commit: e7e72ecfe7d7 }
  - { path: docs/adr/ADR-003-react-compiler.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-004-shared-validation-vectors.md, commit: 5c0a4d0d2b9d }
  - { path: docs/adr/ADR-005-id-strategy.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-006-date-time-handling.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-007-logging-format.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-008-api-error-format.md, commit: 67528c7c4569 }
  - { path: docs/adr/ADR-009-password-hashing.md, commit: d62ca60c074a }
  - { path: docs/adr/ADR-010-session-generation.md, commit: 67528c7c4569 }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/api/AGENTS.md, commit: 0fd0c70ac820 }
  - { path: apps/api/docs/api-patterns.md, commit: a6b033101dbc }
feedback:
  - {
      at: 2026-11-23T20:47:38Z,
      from: HUMAN_SPEC_APPROVAL,
      comment: 'F1: тести паралельних запитів не перевіряють причину (лише 401 і по одному запису), тест паралельних запитів US-01-16-api додати до списку змінених тестів; F3 already_linked приймаю; F4 приймаю',
    }
---

# US-01-17-api — Link Google to an existing account

## Summary

"Continue with Google" for an unknown Google `sub` whose verified email belongs to an existing
account now links Google to that account and signs in. Before this story, US-01-16-api refused
it with `account_exists`. The link runs in the workflow's single Unit of Work. It marks the email
Verified and invalidates pending verification tokens. For an Unverified account it also removes
the password and revokes every session (pre-account takeover protection). The endpoint, request,
response and error contract stay the same. Password-less sign-in and reset already behave as
GOOG-AC-11/12 require; this story covers them with tests.

## Acceptance criteria

Story ACs map to spec ACs as follows:

- story AC-1 → AC-1;
- story AC-2 → AC-2;
- story AC-3 → AC-3 (sign-in by `sub`) and AC-4 (one identity per account);
- story AC-4 → AC-6;
- story AC-5 → AC-7;
- AC-5 comes from clarification Q2 (concurrency).

- **AC-1** Given an unknown `sub` with `email_verified === true` and a usable email, and an
  account whose normalized email equals the Google email's (any letter case, D-01-15), when the
  endpoint is called, then it answers `200` with credentials for that account and
  `isNewAccount: false`. One transaction commits all of the following:
  - one `external_identities` row (`GOOGLE`, `sub`, `email_at_link` = the trimmed Google email,
    `linked_at = now`);
  - `email_verified_at = now` when it was null, and unchanged when it was set;
  - every unused verification token of the account invalidated at `now`;
  - `session_generation` bumped, every open session revoked, and one new session of the new
    generation.

  The account's `email`, `full_name` and `time_zone` stay unchanged. No Workspace, Membership,
  outbox event or email is created (C1). The success is not counted by the `google_sign_in`
  throttle (`clearAfterSuccess`). _(GOOG-AC-05, GOOG-04, BR-033, BR-003, SES-01, ADR-010, C1,
  clarification Q2)_

- **AC-2** Given the AC-1 case:
  - **Unverified target:** in the same transaction `password_hash` becomes `null`. Access and
    refresh tokens issued before the link are refused (`401 session_invalid`), and email sign-in
    with the old password answers `401 invalid_credentials`.
  - **Verified target:** `password_hash` is unchanged, and email sign-in with that password still
    succeeds after the link.

  _(GOOG-AC-06, GOOG-04, BR-033, clarification Q2)_

- **AC-3** Given an account linked to `sub` S, when a later call for S carries a different Google
  email (including one that belongs to another account, or with `email_verified: false`), then it
  signs in the linked account by `sub` (`200`, `isNewAccount: false`). No account, identity or
  link is created, the account's email is unchanged, and the other account is untouched.
  _(GOOG-AC-07, GOOG-05, BR-033)_
- **AC-4** Each of these cases answers `401 google_sign_in_failed` with no `fieldErrors`, the
  same body as every US-01-16-api refusal. It writes nothing except the counted throttle failure.
  The target account's password, verification state, tokens and sessions stay unchanged.
  - The `sub` is unknown, the email matches an account, and `email_verified` is not `true`.
  - The `sub` is unknown, and the matching account is already linked to a different Google
    `sub` (one account has at most one Google identity).

  _(GOOG-05, BR-033, ADR-002 §3, BR-005, clarification Q2)_

- **AC-5** Given two concurrent calls that would both link one account, either with the same new
  `sub` or with two different new `sub`s, then afterwards the account has exactly one
  `external_identities` row and neither call answers `500`. At least one call answers `200` with
  `isNewAccount: false`. The other answers either `401 google_sign_in_failed` or, for the same
  `sub` when its lookup ran after the first call committed, `200` with `isNewAccount: false`
  (AC-3). The refusal's log-only reason is not part of this AC: when both unique indexes are
  violated, which one PostgreSQL reports is not guaranteed. _(GOOG-05, NFR-003, clarification
  Q2, HUMAN_SPEC_APPROVAL F1)_
- **AC-6** Given an account without a password (Google-created or linked from Unverified), when
  email sign-in is called with any password, then it answers `401 invalid_credentials`. The
  body is the same as for a wrong password, and the failure is counted by the `sign_in` throttle.
  _(GOOG-AC-11, LOGIN-01, BR-005)_
- **AC-7** Given an account without a password:
  - Forgot Password answers the neutral `204` and sends a reset email (one
    `identity.password_reset_requested` event, then the handler answers `sent`).
  - Confirming that reset sets the account's first password.
  - The `external_identities` row is unchanged.
  - Afterwards both email sign-in with the new password and Google sign-in by `sub` succeed.

  _(GOOG-AC-12, RESET-05, D20, D-01-33, D-01-34)_

## Out of scope

- Unlinking or managing connected accounts; linking a Google account whose email differs from the
  account email (epic §2 Out of scope).
- A "Google was linked" notification email or outbox event (C1).
- The BFF and UI (US-01-11-web); deletion re-authentication (EPIC-09, GOOG-08).
- Pending password-reset tokens of a linked Unverified account: they stay valid (clarification
  Q2, BR-005).
- Clearing the `sign_in` throttle's account counter on link: no rule asks for it (D-01-34 covers
  password reset only).

## Design — api

### Endpoints

No change. The endpoint is `POST /api/v1/auth/google/sign-in` (`signInWithGoogle`), public behind
the BFF. It answers `200` `GoogleSignInResponseDto`, and the link branch answers
`isNewAccount: false`. The owner is still `workflows/registration` (`ContinueWithGoogle`).

### Request DTO / Response DTO

No change (`GoogleSignInRequestDto`, `GoogleSignInResponseDto`, US-01-16-api spec v4).

### Errors (ADR-008 `ApiError`)

No new status or code. The US-01-16-api table stands:

- `400 validation_failed`;
- `401 google_sign_in_failed`;
- `429 rate_limited` with `Retry-After`;
- `500 internal_error`.

The closed `GoogleSignInFailureReason` set (log only, `identity/domain/errors.ts`) changes as
follows.

| Reason            | When                                                                                                                                                                                                           |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `account_exists`  | Kept, but now only for two races: the `(provider, subject)` unique violation (US-01-16-api AC-4, AC-5 here), and an email registration that commits between the link lookup and `insertUser` (see Resolution). |
| `already_linked`  | New (accepted at HUMAN_SPEC_APPROVAL, F3). An `(user_id, provider)` unique violation: the target account already has a Google identity (AC-4, AC-5). In a race either reason may be logged (see Concurrency).  |
| all other reasons | Unchanged.                                                                                                                                                                                                     |

### Authorization

Unchanged. The endpoint is public, and the authenticated subject comes only from the verified ID
token. Linking needs control of the verified Google account for that email (BR-005, BRD §174),
and nothing in the request body names an account.

### Domain rules and ownership

**Resolution (BR-033, UF-08 step 4)** runs in the `continue-with-google` workflow's one Unit of
Work. Step 2 is new.

1. **Known `sub`:** `signInKnown` (unchanged, AC-3). Email and `email_verified` are ignored.
2. **Link:** `email = creatableEmail(claims)`. It throws `email_unverified` or `email_unusable`,
   the same check as create (ADR-002 §3: `email_verified` is required to create or link). Then
   `accounts.lockLinkTarget(normalizeEmail(email), tx)`. If it finds an account, link it (below)
   and return `isNewAccount: false`.
3. **Create:** unchanged (US-01-16-api). An `EmailAlreadyRegisteredError` from `insertUser` still
   maps to `account_exists`. A failed `INSERT` aborts the PostgreSQL transaction, so this race
   cannot fall back to a link; it is the generic failure (clarification Q2).

**Link (GOOG-04, GOOG-AC-05/06, C1)**, new `GoogleSignIn.link`, in this order inside the
transaction:

1. `lockLinkTarget` locks the `users` row (`SELECT … FOR UPDATE`) and returns
   `{ userId, emailVerifiedAt }`. "Unverified" means `emailVerifiedAt === null` in this locked
   read, and nothing else.
2. `identities.insert({ userId, provider: 'GOOGLE', subject, emailAtLink: email, linkedAt: now })`.
   A unique violation throws `GoogleSignInFailedError`: `account_exists` for
   `(provider, subject)`, `already_linked` for `(user_id, provider)`. The Unit of Work rolls back.
3. `accounts.applyGoogleLink({ userId, removePassword: emailVerifiedAt === null, now }, tx)`
   returns the new generation. It is one statement, like `resetPassword`:
   - `email_verified_at = COALESCE(email_verified_at, now)`;
   - `password_hash = NULL` only when `removePassword` is set;
   - `session_generation = session_generation + 1`;
   - `RETURNING session_generation`.
4. `verifications.invalidateUnused(userId, now, tx)`.
5. `sessions.revokeOpen(userId, now, tx)`.
6. `startSession` (existing): create the session with the new generation, then
   `clearAfterSuccess`.

Lock order is `users` → client counter, as in email sign-in (api-patterns §9). The workflow skips
`createPersonal` and the outbox on this branch (C1).

**Concurrency (AC-5).** Two links of one account serialize on the `users` row lock. The second
one's `INSERT` then hits a unique index, and either violation maps to the generic failure. A
second call with the same `sub` whose `findUserIdBySubject` runs after the first commit signs in
by `sub` (AC-3). The unique indexes stay the only arbiter, so no extra pre-check is added. A
same-`sub` loser that reaches `link` violates both `(provider, subject)` and `(user_id, provider)`;
PostgreSQL reports only one of them, in an order nothing guarantees, so its log reason may be
`account_exists` or `already_linked`. Both answer the same `401`, and race tests assert only the
refusal (`GoogleSignInFailedError` / `401 google_sign_in_failed`) and the row counts, never the
reason (HUMAN_SPEC_APPROVAL F1). Sequential refusals (AC-4) violate one index only and keep a
deterministic reason.

**Existing behaviour covered by tests (AC-6, AC-7).** No code change is expected:

- `SignIn` verifies against the dummy hash when `passwordHash === null`, then throws
  `InvalidCredentialsError` (`sign-in.ts`).
- `RequestPasswordReset` and `IssuePasswordResetEmail` do not look at the password.
- `ConfirmPasswordReset` stores the hash unconditionally (`resetPassword`) and never touches
  `external_identities`.

If a test shows a gap, it is a defect to fix within this story's scope.

**Pending verification emails.** `IssueVerificationEmail` returns `'skipped'` for a Verified
account, so an `identity.user_registered` or resend event that is still queued sends nothing after
the link.

### Ports and contracts (`identity`)

| Port / class                    | Change                                                                                                                                                                           |
| ------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `AccountRepository`             | New `lockLinkTarget(emailNormalized, tx): Promise<{ userId; emailVerifiedAt: Date \| null } \| null>` (`FOR UPDATE`).                                                            |
| `AccountRepository`             | New `applyGoogleLink({ userId, removePassword, now }, tx): Promise<number>`. It is one `UPDATE … RETURNING session_generation` and throws if the row is missing.                 |
| `EmailVerificationRepository`   | New `invalidateUnused(userId, now, tx)`. `issue` reuses it for its existing first step.                                                                                          |
| `ExternalIdentityRepository`    | The `insert` contract also maps an `(user_id, provider)` violation (`external_identities_user_id_provider_key`) to `already_linked`.                                             |
| `GoogleSignIn`                  | New `link(pending, now, tx): Promise<SignedInAccount \| null>` (steps above). The constructor gains `EmailVerificationRepository`, so `IdentityModule`'s factory wiring changes. |
| `GoogleSignInFailureReason`     | Adds `already_linked`.                                                                                                                                                           |
| `ContinueWithGoogle` (workflow) | `signInKnown` → `link` → `create`. `link` non-null returns `{ account, isNewAccount: false }`. The `abandon`, `issueCredentials` and error handling are unchanged.               |

`create` still calls `creatableEmail` itself. The duplicate call is pure and cheap, and it keeps
`create` correct on its own.

### Persistence

No schema change and no migration. `external_identities` with both unique indexes and the
nullable `users.password_hash` exist since US-01-16-api.

### Side effects

None new. Linking enqueues no outbox event and sends no email (C1). Google is called only in
`begin`, before the Unit of Work.

### Throttle

`google_sign_in` is unchanged:

- A link is a success: `clearAfterSuccess` inside the transaction gives back only its own
  reservation and keeps earlier failures. It is not counted.
- Every AC-4/AC-5 refusal keeps its reservation, as a counted failure.
- The `sign_in` and `password_reset` policies are untouched.

### Logging (ADR-007)

- A link logs the existing `user signed in with google` line with `{ userId }` (controller,
  `isNewAccount: false`).
- A refusal logs `google sign-in refused` with `{ reason }` (now possibly `already_linked`).
- No new message or field. The Google email, `sub`, code, verifier, nonce and tokens are never
  logged (US-01-16-api AC-6).

### Shared vectors

None: no web form mirrors a rule of this story (ADR-004).

### OpenAPI

No change. The `401` description is `` `google_sign_in_failed`. `` and does not mention the
refusal. `packages/api-client` is not regenerated, and `test/openapi.e2e-spec.ts` must stay
green.

### Existing tests that change (AGENTS.md §6)

This spec supersedes the US-01-16-api spec v4 AC-3 bullet "an account with that normalized email
exists". Since GOOG-04, that case is a link and no longer a refusal. These tests encoded the old
behaviour and are rewritten to it, not deleted to hide a defect:

- `apps/api/src/workflows/registration/continue-with-google.int-spec.ts`, the test "refuses an
  unknown sub whose email (other case) belongs to a password account…" (AC-3 block). It becomes
  the AC-1/AC-2 link tests.
- `apps/api/test/auth-google-sign-in.e2e-spec.ts`, the refusal case "an account with the email
  exists" in `every refusal is the same 401 (AC-3)`. It is replaced by the AC-4 refusals
  (`email_verified: false` with a matching email, and an already-linked account).
- `apps/api/src/modules/identity/application/google-sign-in.spec.ts`, the test "maps a taken
  email to account_exists…". It stays, now described as the registration race in `create`.
- `apps/api/src/workflows/registration/continue-with-google.int-spec.ts`, the test "leaves one of
  each row, never a 500, exactly one new account, and signs in afterwards (AC-4)" in
  `AC-4 two concurrent first calls for one new sub`. Its loser can now fail in `link` with either
  reason, so it asserts only `GoogleSignInFailedError` and drops
  `toMatchObject({ reason: 'account_exists' })`; the row-count and outcome assertions stay
  (HUMAN_SPEC_APPROVAL F1).

Test doubles adapt without changing the behaviour they encode (spec-review F2):

- `apps/api/src/workflows/registration/continue-with-google.spec.ts`: the `GoogleSignIn` `vi.fn`
  fake gains `link`, returning `null` by default so the existing create and known-`sub` paths are
  unchanged; the expected call log gains `link` between `signInKnown` and `create`.
- `apps/api/test/support/identity-fakes.ts`: `FakeAccountRepository` gains `lockLinkTarget` and
  `applyGoogleLink`, `FakeEmailVerificationRepository` gains `invalidateUnused`, and
  `FakeExternalIdentityRepository` can reject with `already_linked`, as the new abstract members
  require.

### Test levels (for planning)

| AC   | Level                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| ---- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC-1 | unit: `GoogleSignIn.link` with fakes (call order, `removePassword` decision, `clearAfterSuccess`), `ContinueWithGoogle` (link branch skips Workspace and outbox). int: one transaction writes the identity row, `email_verified_at`, invalidated tokens, generation bump, revoke and new session; email/name/time zone unchanged; no workspace, membership or outbox row; counter not raised. int (all-or-nothing, api-patterns §3, like US-01-16-api's `FAILING_STEPS`): a failure injected into `applyGoogleLink`, `invalidateUnused`, `revokeOpen` or `sessions.create` leaves no identity row; `password_hash`, `email_verified_at` and `session_generation` are unchanged; tokens stay unused and sessions open; the client counter is not raised (`abandon` releases). e2e: `200`, `isNewAccount: false`, the token is the existing account's |
| AC-2 | unit: Unverified → `removePassword: true`, Verified → `false`. int: `password_hash` null vs kept. e2e: Unverified target, the old access and refresh tokens give `401 session_invalid` and password sign-in gives `invalid_credentials`; Verified target, password sign-in succeeds after the link                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| AC-3 | int: link, then a call for the same `sub` with another account's email (and with `email_verified: false`) signs in the linked account; row counts unchanged; both accounts' emails unchanged                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| AC-4 | int: each refusal leaves the target row, tokens and sessions unchanged and counts one failure (`already_linked`, `email_unverified`). e2e: byte-identical `401` body. int: `PrismaExternalIdentityRepository.insert` maps the `(user_id, provider)` violation to `already_linked`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| AC-5 | int, real database, fake provider, `Promise.all`: same new `sub` ×2, and two different new `sub`s; assert one identity row, no `500`, the allowed outcomes; a refusal is asserted as `GoogleSignInFailedError` only, never its reason (F1). As in US-01-16-api AC-4, no interleaving is forced                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| AC-6 | e2e: Google-created and linked-from-Unverified accounts answer `invalid_credentials` with the wrong-password body                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| AC-7 | e2e: a Google-only account, Forgot Password `204` plus the event and handler `sent`; confirm with the token; the identity row is unchanged; email sign-in and Google sign-in by `sub` both answer `200`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |

## Open points

- **Derived choices.** None is a new product rule:
  - the new log-only reason `already_linked` (accepted at HUMAN_SPEC_APPROVAL, F3);
  - `email_at_link` keeps the Google email's own case, which may differ from `users.email`;
  - the link inserts the identity before the account update, so a refused link writes nothing
    else.
- **Accepted security leftovers (HUMAN_SPEC_APPROVAL F4).** Pending password-reset tokens of a
  linked Unverified account stay valid (Out of scope), and the verification-handler race below is
  not closed. Both reach only the owner of the verified inbox.
- **Race with the verification handler (accepted).** `IssueVerificationEmail` reads the account
  without the `users` lock. If it reads just before a link commits, it can store a token and send
  an email after the link. That token only reaches the verified inbox owner, and consuming it
  keeps the existing `email_verified_at` (`markEmailVerified` sets only null). It is not fixed
  here: no rule requires it, and the fix belongs to that handler.
- **No dedicated "linked" log line.** A link is logged as a Google sign-in (`userId`). An audit
  line for linking would need a workflow result flag. No requirement asks for one.
- **Migration review.** Not needed: there is no migration.

## Feedback addressed

| Source                      | Item                                                | Change                                                                                                                                                                                                                                             |
| --------------------------- | --------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| HUMAN_SPEC_APPROVAL comment | F1 race tests and the refusal reason                | AC-5 and the Concurrency paragraph state that race tests assert only the refusal (`401` / `GoogleSignInFailedError`) and one row of each, never the reason; AC-5 test level updated; US-01-16-api race test added to "Existing tests that change". |
| HUMAN_SPEC_APPROVAL comment | F3 `already_linked`                                 | Accepted; recorded in the Errors table and Open points.                                                                                                                                                                                            |
| HUMAN_SPEC_APPROVAL comment | F4 accepted security leftovers                      | Accepted; recorded as one Open point (pending reset tokens, verification-email race).                                                                                                                                                              |
| spec-review v1              | F2 fakes need `link` and the new repository methods | "Existing tests that change" lists the `GoogleSignIn` fake's `link` and the `identity-fakes.ts` additions.                                                                                                                                         |
