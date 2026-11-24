---
artifact_type: specification
story: US-01-03-api
layer: api
version: 2
status: APPROVED
risk: high
updated_at: 2026-11-18T18:38:36Z
produced_by: spec-writer
inputs:
  - { path: docs/stories/epic-01/US-01-03-api/story.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-03-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-01/decisions.md, version: 21 }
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
  - { path: docs/adr/ADR-008-api-error-format.md, commit: 67528c7c4569 }
  - { path: docs/adr/ADR-009-password-hashing.md, commit: d62ca60c074a }
  - { path: docs/adr/ADR-010-session-generation.md, commit: 67528c7c4569 }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/api/AGENTS.md, commit: 0fd0c70ac820 }
  - { path: apps/api/docs/api-patterns.md, commit: b468d173de63 }
feedback:
  - {
      at: 2026-11-18T18:37:23Z,
      from: SPEC_REVIEW,
      key: changes_required,
      path: docs/stories/epic-01/US-01-03-api/spec-review.md,
      version: 1,
    }
---

# US-01-03-api — Register an account

## Summary

A public `POST /api/v1/auth/register` lets a visitor create an account. NestJS validates every
field with the D-01-11 rules and reports all failures at once. One Unit of Work in
`workflows/registration` then creates the Unverified User, the personal Workspace, the OWNER
Membership, the `identity.user_registered` outbox event and the first session. The response is the
same credentials body as sign-in, so the BFF can sign the user in without a second call (REG-04).
A duplicate email (any letter case, also under a race) gets `409 email_already_registered`.
Repeated duplicates from one client are throttled (C6).

## Acceptance criteria

- **AC-1** Given a valid body (`fullName`, `email`, `password`, matching `passwordConfirmation`,
  `acceptTerms: true`, optional `timeZone`, `locale`), when `POST /api/v1/auth/register` is
  called, then the response is `201` with `{ accessToken, accessTokenExpiresAt, refreshToken,
sessionExpiresAt }`, and after the request all of the following are committed:
  - an `app.users` row with `full_name` = trimmed name, `email` = trimmed email,
    `email_normalized` = trimmed + `toLowerCase()`, an Argon2id `password_hash` (never the
    password), `email_verified_at = null` (Unverified), `terms_accepted_at` = `Clock.now()` and
    `session_generation = 0`;
  - one `app.workspaces` row with `kind = PERSONAL` and one `app.memberships` row
    (`role = OWNER`) linking it to the user;
  - one `app.outbox_events` row with `type = 'identity.user_registered'`,
    `ids = { userId }` and `locale` = body `locale` when it is `en` or `uk`, else `en`;
  - one `app.auth_sessions` row with `generation = 0`.

  The returned access token is accepted by `SessionGuard` (e.g. `GET /api/v1/account` → `200` with
  the registered name and email), with no email verification needed. One `info` log line carries
  `userId` and no email, name or password.
  _(REG-AC-07, REG-AC-09, ONB-AC-01, ONB-AC-02, REG-03, REG-04, BR-001, D-01-04, D-01-12,
  D-01-15, D-01-17, D-01-27, C5, A1, Q8, Q10)_

- **AC-2** Given a body where one or more fields break their rule (table "Request DTO"), then the
  response is `400 validation_failed` with `fieldErrors` naming **every** failing field with the
  codes listed there. No row is written to `users`, `workspaces`, `memberships`, `outbox_events`,
  `auth_sessions` or `throttle_counters`, and no password hash is computed. The api tests iterate the
  shared vector sets `fullNameVectors`, `emailVectors`, `passwordVectors` and
  `passwordConfirmationVectors`: every `accept` value passes that field's rules and every `reject`
  value fails them.
  _(REG-AC-02, REG-AC-03, REG-AC-05, REG-AC-06, BR-002, BR-006, PWD-01, PWD-02, D-01-11, C1–C4,
  A4, ADR-004, ADR-008)_

- **AC-3** Given an account already exists whose `email_normalized` equals the request's (any
  letter case, surrounding spaces), when registering, then the response is
  `409 email_already_registered` (no `fieldErrors`), no row is added to `users`, `workspaces`,
  `memberships`, `outbox_events` or `auth_sessions`, and the client's `registration` counter in
  `app.throttle_counters` records exactly one more failure (the counted `409` of AC-4). Given two
  concurrent registrations with the same email in different letter case (from distinct client
  keys), then exactly one gets `201` and the other `409`, and exactly one user, one workspace, one
  membership, one event and one session exist for that email. This also covers a repeat after a committed registration whose BFF
  session failed: it gets `409` and creates no second account.
  _(REG-AC-03, REG-AC-04, REG-AC-10 second half, REG-02, BR-001, BR-005, NFR-003, D-01-15, Q9)_

- **AC-4** Given one client (`X-Client-Ip`) has used up the `registration` policy's free
  failures with `409` answers, when it registers again (any email), then the response is
  `429 rate_limited` with an integer `Retry-After` ≥ 1, no hash is computed, nothing is written
  (the refusal rolls back inside `reserve`, §9; counters stay unchanged), and one `warn` line carries `scope`, `failureCount` and
  `retryAfterSeconds`. A `400` never counts. A `201` never counts and leaves earlier failures in
  place. Another client key is not affected.
  _(NFR-003, BR-005, C6, D-01-16, api-patterns §9)_

- **AC-5** Given any write of the registration Unit of Work fails (user, workspace, membership,
  outbox event or session insert), then the original error propagates as `500 internal_error`
  and no user, workspace, membership, event or session from that request remains. The throttle
  reservation is released, so the failure is not counted.
  _(REG-AC-10, REG-AC-07, BR-001, AGENTS.md §3.9, api-patterns §1)_

- **AC-6** Given `timeZone` is a string that `Intl.DateTimeFormat` accepts as `timeZone` and does
  not start with `+` or `-`, then `users.time_zone` stores it exactly as sent. Given it is
  missing, `null`, not a string, empty, padded with spaces, an unknown name or a UTC-offset form
  (`+02:00`), then `users.time_zone = 'UTC'`. A `timeZone` value never causes a `400`.
  Required cases: `Europe/Kyiv` → `Europe/Kyiv`, `europe/kyiv` → `europe/kyiv`, `UTC` → `UTC`,
  `Etc/GMT+3` → `Etc/GMT+3`; `+02:00`, `""`, `" Europe/Kyiv"`, `"Foo/Bar"`, `42`, missing → `UTC`.
  _(REG-05, D2, A2)_

REG-AC-10 is covered by AC-5 (no partial provisioning) and AC-3 (a repeat after commit does not
duplicate the account).

## Out of scope

- The verification email and its token (US-01-06-api handles `identity.user_registered`).
- Registration with Google (US-01-16-api), which reuses `PersonalWorkspaces` and the
  `users.time_zone` / `terms_accepted_at` columns.
- BFF session establishment, Welcome and the registration page (US-01-03-web).
- Editing the timezone (EPIC-09) and any workspace name (post-MVP, D-01-27).
- Storing a Terms/Privacy version (A1).

## Design — api

### Placement and module boundaries

| Piece                                                                                            | Location                                                                         | Why                                                                                                                                                                                                                            |
| ------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `RegistrationModule`, `RegistrationController`, request/response DTO, `RegisterAccount` workflow | `src/workflows/registration/`                                                    | Cross-module atomic use case (AGENTS.md §3.9, apps/api/AGENTS.md "workflows/"). A module may not import a workflow, so the endpoint lives here.                                                                                |
| Name, email, password rules (pure predicates)                                                    | `identity/domain/` (`full-name.ts`, `email.ts`, `password-policy.ts`)            | `identity` owns the account and its credentials.                                                                                                                                                                               |
| Timezone fallback `resolveTimeZone(value: unknown): string`                                      | `identity/domain/time-zone.ts`                                                   | The timezone is a profile field of the user (REG-05).                                                                                                                                                                          |
| class-validator decorators for those rules                                                       | `identity/presentation/`, re-exported from `identity/contracts`                  | Precedent: `CurrentPrincipal` is re-exported the same way. US-01-09/10-api use them inside `identity`.                                                                                                                         |
| `MaxUtf16Length` (moved) and new `MinUtf16Length`                                                | `src/common/`                                                                    | Technical validation plumbing (api-patterns §7) with two concrete users: `identity` (`SignInRequestDto`, `RefreshSessionRequestDto` use `MaxUtf16Length` today) and `workflows/registration` (`RegisterRequestDto` uses both). |
| `AccountRegistration` application service                                                        | `identity/application/`, exported from `identity/contracts`                      | Throttle, hashing, user + session insert and token issue stay inside `identity`.                                                                                                                                               |
| `PersonalWorkspaces` application service, its repository and Prisma adapter                      | `workspaces/{application,infrastructure}/`, exported from `workspaces/contracts` | `workspaces` owns workspaces and memberships (D-01-27). First code in this module.                                                                                                                                             |

`identity/contracts` gains: `AccountRegistration`, its input/output types, `EmailAlreadyRegisteredError`,
`ThrottledError`, `clientKeyFrom`, `USER_REGISTERED_EVENT`, and exactly four rule decorators (each
registered under the constraint name whose snake case is its `fieldErrors` code, via the existing
pipe's `toSnakeCase`): `NoControlCharacters` (`controlCharacters` → `control_characters`),
`IsEmailAddress` (`isEmail` → `is_email`), `MeetsPasswordPolicy` (`passwordPolicy` →
`password_policy`) and `MatchesPassword` (`matchesPassword` → `matches_password`).
`RegisterRequestDto` takes those four from `identity/contracts`, `MinUtf16Length` and
`MaxUtf16Length` from `src/common/`, and `IsString`, `Equals`, `Allow` from `class-validator`.
Nothing else is shared.
`workspaces/contracts` gains: `PersonalWorkspaces`. Nothing else is published. No Prisma type
crosses a contract (AGENTS.md §3.6). Dependencies: `workflows/registration` → `identity`,
`workspaces`, `common/outbox`, `common/unit-of-work`. Neither module imports the other or the
workflow (§3.7).

### Endpoint

| Method | Path                    | Auth              | Success                          |
| ------ | ----------------------- | ----------------- | -------------------------------- |
| POST   | `/api/v1/auth/register` | public (no guard) | `201` with `RegisterResponseDto` |

Swagger: `@ApiOperation({ operationId: 'register' })`, `@ApiCreatedResponse`, `@ApiBadRequestResponse`,
`@ApiConflictResponse`, `@ApiTooManyRequestsResponse` (with `Retry-After` header), each error with
`ApiErrorBody`; `@ApiHeader('X-Client-Ip', required: false)` as on sign-in. Regenerate
`packages/api-client` with `openapi:generate`; `test/openapi.e2e-spec.ts` must pass (§7).

### Request DTO — `RegisterRequestDto`

Validated by the global pipe (api-patterns §7). `stopAtFirstError: false`, so every field reports.
A wrong type always reports `is_string`; other codes of that field may appear too, because
`MaxUtf16Length` moves to `common/` unchanged (it fails non-strings) and `MinUtf16Length` and the
rule decorators behave the same way. Tests assert `toContain('is_string')`, as sign-in's do.
Lengths are `string.length` (UTF-16 units, C1). Unknown properties → `whitelist_validation`
(existing pipe behavior).

| Field                  | Type          | Transform          | Rules (in order) → `fieldErrors` code                                                                                                                                                                                                                                                                                           |
| ---------------------- | ------------- | ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `fullName`             | string        | `trim()` if string | `IsString` → `is_string`; length ≥ 2 (`MinUtf16Length(2)`) → `min_length` (empty and blank included); length ≤ 100 (`MaxUtf16Length(100)`) → `max_length`; no `\p{Cc}` (`/\p{Cc}/u`, `NoControlCharacters`) → `control_characters`. (BR-006, C4)                                                                                |
| `email`                | string        | `trim()` if string | `IsString` → `is_string`; matches the WHATWG regex below → `is_email` (empty included). This is `IsEmailAddress`, a custom decorator registered with the name `isEmail` that wraps the shared regex, not `@Matches` (whose code would be `matches`); length ≤ 254 (`MaxUtf16Length(254)`) → `max_length`. (REG-AC-03, C3)       |
| `password`             | string        | none (ADR-009)     | `IsString` → `is_string`; length ≥ 8 (`MinUtf16Length(8)`) → `min_length`; length ≤ 128 (`MaxUtf16Length(128)`) → `max_length`; has `\p{Lu}`, `\p{Ll}`, `[0-9]` and a char that is neither `\p{L}` nor `\p{N}` (all `u` flag, `MeetsPasswordPolicy`) → `password_policy` (one code for any missing class). (BR-002, PWD-01, C2) |
| `passwordConfirmation` | string        | none               | `IsString` → `is_string`; `=== password` (raw values, checked even when `password` itself is invalid, `MatchesPassword`) → `matches_password`. (REG-AC-06, A4)                                                                                                                                                                  |
| `acceptTerms`          | boolean       | none               | `Equals(true)` → `equals` (missing, `false`, `"true"`, `1` all fail). (REG-AC-02, A1)                                                                                                                                                                                                                                           |
| `timeZone`             | any, optional | none               | `@Allow()`; never an error. Resolved by `resolveTimeZone` (AC-6).                                                                                                                                                                                                                                                               |
| `locale`               | any, optional | none               | `@Allow()`; never an error. Passed to the outbox only when it is a string; `normalizeLocale` maps anything but `uk` to `en` (Q10).                                                                                                                                                                                              |

Email regex (WHATWG HTML5 `type=email`, ASCII only, no dot required), the same string in Zod:

```text
^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$
```

`@ApiProperty` documents `minLength`/`maxLength` (2/100, 8/128, 254), `pattern` for `email`,
`acceptTerms` as `enum: [true]`, `timeZone` and `locale` as optional strings
(`locale` `enum: ['en', 'uk']`, documented as "anything else → en").

### Response DTO — `RegisterResponseDto`

Same four fields and Swagger descriptions as `SignInResponseDto` (Q8), declared in the workflow
(a module's `presentation/` DTO is not imported across boundaries):

| Field                  | Type                 |
| ---------------------- | -------------------- |
| `accessToken`          | string (HS256 JWT)   |
| `accessTokenExpiresAt` | ISO 8601 UTC instant |
| `refreshToken`         | string (opaque)      |
| `sessionExpiresAt`     | ISO 8601 UTC instant |

### Errors (ADR-008 `ApiError`)

| Status | `code`                     | When                                                                         | Extra                     |
| ------ | -------------------------- | ---------------------------------------------------------------------------- | ------------------------- |
| 400    | `validation_failed`        | any DTO rule fails; body not a JSON object (no `fieldErrors` then)           | `fieldErrors` per table   |
| 409    | `email_already_registered` | unique violation on `users.email_normalized` (no pre-check is relied on, Q9) | none                      |
| 429    | `rate_limited`             | `registration` policy refuses the client                                     | `Retry-After` header (§7) |
| 500    | `internal_error`           | anything else, incl. a unique violation on any other constraint              | logged once (§7)          |

### Authorization

Public endpoint, no `SessionGuard`. Any caller may register. Only the BFF can reach NestJS
(AGENTS.md §3.5), which is why `X-Client-Ip` is trusted (D-01-16).

### Flow — `RegisterAccount.execute` (workflow)

1. Pipe validates (`400` stops here: no throttle, no hash).
2. `accounts.begin({ clientKey: clientKeyFrom(header), password })`: reserves the `registration`
   policy (refusal → `ThrottledError`), then hashes the password with `PasswordHasher` **outside**
   any transaction (api-patterns §1). Returns an opaque `PendingAccount` (reservation + hash).
3. `now = clock.now()`; `unitOfWork.run(tx => …)`:
   1. `accounts.create(pending, { fullName, email, timeZone: rawTimeZone, termsAcceptedAt: now }, tx)`.
      It inserts the user (`emailNormalized` via `normalizeEmail`, `timeZone` via
      `resolveTimeZone`), inserts the session (`generation 0`, `newSessionTimes(now)`, refresh token
      hash), and calls `throttle.clearAfterSuccess`. It returns `{ userId, session }`. The Prisma
      adapter turns a `P2002` whose target is `email_normalized` into `EmailAlreadyRegisteredError`.
   2. `workspaces.createPersonal(userId, tx)` → `{ workspaceId }`.
   3. `outbox.enqueue({ type: USER_REGISTERED_EVENT, ids: { userId }, locale }, tx)`.
4. After commit: `accounts.issueCredentials(session, now)` signs the access JWT (as sign-in) and
   returns the four response fields. Log `info` `'user registered'` `{ userId }`.
5. On error: `EmailAlreadyRegisteredError` keeps the reservation (counted failure) → `409`;
   `ThrottledError` → `429` + `warn` `'registration throttled'` `{ scope, failureCount,
retryAfterSeconds }`; any other error before commit → `accounts.abandon(pending)` (best-effort
   `release`), rethrow → `500`.

No `revokeOpen` or generation bump is needed: the user is new, `session_generation` starts at `0`
and the session carries `generation 0` (ADR-010).

### Domain rules

| Rule                                                                                                    | Owner            | Source                          |
| ------------------------------------------------------------------------------------------------------- | ---------------- | ------------------------------- |
| Full Name: `trim()`, 2–100 UTF-16 units, no `\p{Cc}`; stored trimmed; inner spaces kept                 | `identity`       | BR-006, D-01-11 (4), C4         |
| Email: `trim()`, WHATWG regex, ≤ 254 units; stored trimmed; unique on `trim().toLowerCase()`            | `identity`       | REG-AC-03, D-01-11 (3), D-01-15 |
| Password: 8–128 units, `\p{Lu}` + `\p{Ll}` + `[0-9]` + non-`\p{L}`/`\p{N}`; never trimmed or normalized | `identity`       | BR-002, D-01-11 (2), ADR-009    |
| Confirmation equals password exactly (`===`)                                                            | `identity` (DTO) | BR-002, A4                      |
| Consent must be `true`; stored as `terms_accepted_at = Clock.now()`                                     | `identity`       | REG-01, A1, ADR-006             |
| Timezone: valid per AC-6, else `UTC`                                                                    | `identity`       | REG-05, A2                      |
| New account is Unverified (`email_verified_at` null)                                                    | `identity`       | REG-04, REG-AC-09               |
| One personal Workspace with one OWNER Membership per new user, created in the same transaction          | `workspaces`     | BR-001, D-01-27, C5             |
| All-or-nothing provisioning; side effects only via outbox                                               | workflow         | BR-001, AGENTS.md §3.9–3.10     |

### Throttle — `registration` policy (C6, api-patterns §9)

- One small change to the §9 mechanism: `ThrottlePolicy.account` becomes optional, and
  `AttemptThrottle.reserve / clearAfterSuccess / release` handle only the scopes the policy
  declares. `sign_in` is unchanged (both scopes). `registration` declares only `client`, keyed by
  `clientKeyFrom(X-Client-Ip)`; a missing or malformed header uses the shared `unknown` bucket.
  A constant account key is not used (it would serialize every registration on one row).
- Counted failure: `409` only. `400` never reserves. A `201` releases its own reservation in the
  success transaction and keeps earlier failures, like sign-in's client scope today. This way a
  prober cannot reset the counter by registering a throwaway address.
- Config (validated at startup in `parseIdentityConfig`, `base ≤ max ≤ expiry`, positive integers,
  added to `IDENTITY_ENV` and `apps/api/.env.example`):

| Key                                   | Default |
| ------------------------------------- | ------- |
| `REGISTRATION_CLIENT_FREE_FAILURES`   | 10      |
| `REGISTRATION_BASE_WAIT_SECONDS`      | 30      |
| `REGISTRATION_MAX_WAIT_SECONDS`       | 900     |
| `REGISTRATION_COUNTER_EXPIRY_SECONDS` | 900     |

### Persistence (`app` schema, one migration)

| Change                                                                     | Detail                                                                                                                                                                                                                                                                                                                     |
| -------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `users.time_zone` (`timeZone String @map("time_zone")`)                    | `text NOT NULL`, added in three statements (api-patterns §6): `ADD COLUMN` nullable, `UPDATE … SET time_zone = 'UTC'` (the REG-05 fallback), `SET NOT NULL`; no default kept. Proven by the §6 migration int test pattern.                                                                                                 |
| `users.terms_accepted_at` (`termsAcceptedAt DateTime? @db.Timestamptz(3)`) | Nullable, **no backfill**. Rows created before registration existed have no recorded consent, and inventing one from `created_at` would fabricate it. Registration (and later US-01-16-api, D19) always sets it.                                                                                                           |
| `enum WorkspaceKind { PERSONAL }` → `workspace_kind`                       | D-01-27.                                                                                                                                                                                                                                                                                                                   |
| `model Workspace` → `app.workspaces`                                       | `id uuid` default `uuidv7()` (ADR-005), `kind`, `created_at timestamptz(3) default now()`. No name column (C5).                                                                                                                                                                                                            |
| `enum MembershipRole { OWNER }` → `membership_role`                        | Only role in MVP.                                                                                                                                                                                                                                                                                                          |
| `model Membership` → `app.memberships`                                     | `id`, `workspace_id` FK → `workspaces.id`, `user_id` FK → `users.id` (both `ON DELETE RESTRICT`), `role`, `created_at`. **`@@unique([userId])`**: in MVP every workspace is personal and a user belongs to exactly one, so this enforces "one personal workspace per user" (C5) in the database. `@@index([workspaceId])`. |

The FK to `users` adds a back-relation field `memberships Membership[]` on `User` in
`schema.prisma`. This is a schema-only link: `identity` code never reads it and `workspaces` never
reads `users` (apps/api/AGENTS.md "Backend rules"). The migration only creates tables, enums and
columns, plus the one backfill `UPDATE` (A3). It has no destructive step.

### Side effects

- Outbox event `identity.user_registered` (`USER_REGISTERED_EVENT` in `identity/contracts`; the
  handler is US-01-06-api's), `ids: { userId }`, `locale` per Q10. It is enqueued in the
  registration transaction (AGENTS.md §3.10, api-patterns §5). It never carries the email, name
  or a token (D-01-12).
- No email is sent by this story.

### Logging (ADR-007, AGENTS.md §7)

- `info` `'user registered'` `{ userId }` once per `201`.
- `warn` `'registration throttled'` `{ scope, failureCount, retryAfterSeconds }` once per `429`.
- `400` and `409` are not logged (§7). Never the email, name, password, hash or tokens.

### Shared vectors (ADR-004)

Written at TEST_FIRST in `packages/shared/src/validation-vectors/`, exported from
`@archipelago/shared/validation-vectors` with the existing `VectorSet` shape
(`{ accept, reject }` of `{ value, note }`), unchanged. Each set names its rule in a comment.
`passwordConfirmationVectors` holds candidate confirmation values; the password they are compared
with is a separate exported constant `passwordConfirmationPassword: string` in the same file. Values are the raw input before any trim. US-01-03-web, US-01-09-web and
US-01-10-web import them.

| Set (file)                                    | Rule                   | Must include — accept                                                                                                                                                                                      | Must include — reject                                                                                                                                                                                                                 |
| --------------------------------------------- | ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `fullNameVectors` (`full-name.ts`)            | BR-006, D-01-11 (4)    | `Al` (2); `'  Al  '`; `' Al '` and `'﻿Al'` (trimmed); `Іван Петренко`; `O'Brien-Smith`; `A  B` (inner spaces kept); `😀` (2 units); `'a'×100`; `' '+'a'×100+' '`; `'A﻿B'` (interior BOM is `Cf`, not `Cc`) | `''`; `'   '`; `A`; `' A '`; `'a'×101`; `'😀'×50+'a'` (101 units); `'Al\nB'`; `'A\tB'`; `'Al\u0000'`; `'Al\u007f'`; `'Al\u0085'` (NEL is `Cc` and not trimmed)                                                                        |
| `emailVectors` (`email.ts`)                   | REG-AC-03, D-01-11 (3) | `user@example.com`; `'  User@Example.COM  '`; `a@b` (no dot); `o'brien+tag@sub.example.co.uk`; a 63-char label; exactly 254 units; `' '` + 254 units + `' '` (trim before the length check)                | `''`; `'   '`; `plainaddress`; `a@`; `@b`; `a@b@c`; `a b@c.d`; `a@b..c`; `a@-b.com`; `a@b-.com`; a 64-char label; `"q"@x.com`; `ім'я@приклад.укр`; `user@exämple.com`; 255 units that otherwise match the regex                       |
| `passwordVectors` (`password.ts`)             | BR-002, D-01-11 (2)    | `Abcdef1!` (8); `Abcdef1 ` (space is special); `' Abcdef1! '` (kept, not trimmed); `Абвгде1!` (Cyrillic); `Abc1😀xy` (8 units); `'Abcdef1\ud800'` (lone surrogate is special); 128 units                   | `Abcde1!` (7); `Ab1😀xy` (7 units); 129 units; `abcdef1!` (no upper); `ABCDEF1!` (no lower); `Abcdefg!` (no digit); `Abcdef١!` (Arabic-Indic digit is not `[0-9]`); `Abcdef12` (no special); `Abcdef1²` (`²` is `\p{N}`, not special) |
| `passwordConfirmationVectors` (`password.ts`) | BR-002, A4             | with `passwordConfirmationPassword = 'Abcd\u00e9f1!'` (NFC `é`): accept that exact string                                                                                                                  | `'Abcde\u0301f1!'` (NFD form, no normalization); `'Abcd\u00e9f1! '` (trailing space); `'abcd\u00e9f1!'` (case); `'Abcd\u00e9f1!\u200b'`; `''`                                                                                         |

Before running api tests that import them: `pnpm --filter @archipelago/shared build`
(api-patterns §3).

### Test levels (for planning)

| AC   | Level                                                                                                                                                                                                                                                                                                        |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| AC-1 | e2e (status, body, `GET /account` with the token) + int (rows, event, session, log line)                                                                                                                                                                                                                     |
| AC-2 | unit (domain predicates and decorators over the vector sets) + e2e (`fieldErrors`, nothing written)                                                                                                                                                                                                          |
| AC-3 | e2e (case-insensitive duplicate, nothing in the five tables, client counter +1) + int (concurrent pair against the real unique index, **distinct client keys**: with one key the first request's `clearAfterSuccess` locks the counter row and the second's `reserve` waits, so the race is never exercised) |
| AC-4 | e2e with small `REGISTRATION_*` values and `uniqueClientIp()`; unit for optional-scope throttle                                                                                                                                                                                                              |
| AC-5 | int with test-only failing adapters per write step (api-patterns §3)                                                                                                                                                                                                                                         |
| AC-6 | unit (`resolveTimeZone` cases) + e2e (stored value)                                                                                                                                                                                                                                                          |

## Open points

- **Promote at HUMAN_ACCEPTANCE (api-patterns):** §9, a policy may declare only the `client`
  scope (registration). §7, `MaxUtf16Length` / `MinUtf16Length` live in `src/common/`. §1 or a
  new §, a workflow module (`workflows/<name>/`) owns its controller and DTOs and reaches modules
  only through `contracts/`. §6, cross-module FKs are allowed in the schema, but neither side's
  code reads the other's relation field.
- **Outbox before US-01-06-api:** no handler exists yet for `identity.user_registered`. The
  processor throws `OutboxNoHandlerError` for each event, retries it, and finally marks it
  `FAILED`. This is harmless in local and test databases. The epic must not be deployed with
  US-01-03-api but without US-01-06-api.
- **`@@unique([userId])` on memberships** encodes the MVP fact "one workspace per user". Shared
  workspaces (post-MVP) replace it, e.g. with a personal-owner column on `workspaces`.
- **`terms_accepted_at` nullable:** only legacy rows (from before registration existed) are null.
  US-01-16-api must set it on the Google path (D19).
- **`timeZone` stored as sent:** `Intl` accepts any letter case and aliases (`Europe/Kiev`), so
  the stored string can differ in case or alias from the canonical one. The EPIC-06 week logic
  should resolve it through the same `Intl` call. Nothing in this story compares timezones.
- **US-01-03-web must send `X-Client-Ip`** on the register call (D-01-16 does not list US-01-03-web
  under Affects; raise at HUMAN_SPEC_APPROVAL so D-01-16 and US-01-03-web's story gain it — not
  edited here). Without it every visitor shares the `unknown` bucket, and 10 duplicates anywhere
  would throttle registration for everyone.
- **`users.time_zone NOT NULL` without default (planning):** every test that inserts users
  directly must now set `timeZone`: `sign-in.int-spec.ts`, `sign-in-throttle.int-spec.ts`,
  `authenticate-access-token.int-spec.ts`, `prisma-account-repository.int-spec.ts`,
  `prisma-session-repository.int-spec.ts`, and the `auth-sign-in`, `auth-sign-out`,
  `session-guard` and `account` e2e suites (or their shared user fixture). The choice follows
  api-patterns §6 and A3; `DEFAULT 'UTC'` instead is a human call at HUMAN_SPEC_APPROVAL.
- **Six ACs (`story_rules.small` allows 5):** the story's AC-3 is split into duplicate (AC-3) and
  throttle (AC-4) because each needs its own tests; the story stays one capability. Confirm at
  HUMAN_SPEC_APPROVAL.
- **Test cleanup (planning):** `memberships` FKs are `ON DELETE RESTRICT`, so `cleanIdentity()`
  (or a registration fixture) must delete memberships, workspaces and `identity.user_registered`
  outbox rows before users.
- The `RegisterResponseDto` shape duplicates `SignInResponseDto` on purpose (boundary). The BFF
  maps both the same way.
