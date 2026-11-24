---
artifact_type: review
story: US-01-03-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-11-19T07:05:00Z
produced_by: story-reviewer
verdict: PASS
inputs:
  - { path: docs/stories/epic-01/US-01-03-api/story.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-03-api/spec.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-03-api/plan.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-03-api/tests.md, version: 3 }
  - { path: docs/stories/epic-01/US-01-03-api/implementation.md, version: 3 }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/api/AGENTS.md, commit: 0fd0c70ac820 }
  - { path: apps/api/docs/api-patterns.md, commit: b468d173de63 }
---

# US-01-03-api — Review

Diff: working tree against story base `8b515b9`, untracked files included. Paths are relative to
`apps/api/` unless they start with `packages/` or `docs/`.

## Verdict

PASS: every check passes and every AC has a passing test. The one blocking finding from v1 (F1, a
leaked e2e user) is fixed. A full e2e and integration run added no rows to `archipelago_test`.

Since v1, the only changed source or test file is `test/auth-register.e2e-spec.ts`
(`find -newer review.md` over `apps/` and `packages/`). The production code is the code v1
reviewed, so v1's correctness, boundary and security review still applies.

## Checks

Environment: PostgreSQL and Mailpit containers healthy via `pnpm db:up`.

| Command | Exit | Result |
| ------- | ---- | ------ |
| `pnpm db:up` | 0 | containers healthy |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | client generated (Prisma 7.10.1) |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | generated (needed before web typecheck/test/build) |
| `pnpm turbo run lint typecheck test build` | 0 | 12/12 tasks; api 643 tests (41 files), web 976 tests (87 files); api lint 0 warnings, 0 errors; the web build's 2 Turbopack warnings predate this story (no web file changed) |
| `pnpm --filter @archipelago/api test:e2e` | 0 | 179/179 (11 files) |
| `pnpm --filter @archipelago/api test:int` | 0 | 118/118 (16 files); the v1 Mailpit timeouts did not recur |
| `openapi:generate` twice, SHA-256 of `packages/api-client/openapi.json` + `src/generated/*.ts` before/after | 0 | identical, so no drift (plan Check 4) |
| `shasum -a 256 -c` over the 30 hashes in `tests.md` v3 | 0 | 30/30 OK |
| Plan Check 7 greps | — | no `forwardRef`; no `workspaces`↔`identity` import; production files in `workflows/` import only `contracts/`. `register-account.int-spec.ts` imports port types for its fakes, which is test-only. The only log calls are `'user registered' {userId}` and `'registration throttled' {…}` |
| Leak check: `count(*)` of `app.users` / `workspaces` / `memberships` / `outbox_events` in `archipelago_test`, before and after the e2e + int runs | — | 13 / 13 / 13 / 14 both times: no new leak |

## AC coverage

| AC | Test | Passing |
| -- | ---- | ------- |
| AC-1 commit + credentials + log | `register-account.spec.ts`, `account-registration.spec.ts`, `register-account.int-spec.ts`, `jose-access-token-issuer.spec.ts` (gen 0), `test/auth-register.e2e-spec.ts` (201 body, now tracked for cleanup; `GET /account`; refresh; one `info` line without PII), `test/openapi.e2e-spec.ts` | yes |
| AC-2 validation, vectors | `register.request.dto.spec.ts` (iterates the four shared sets from `@archipelago/shared/validation-vectors`), `full-name.spec.ts`, `password-policy.spec.ts`, `email.spec.ts`, `utf16-length.spec.ts`, `test/auth-register-validation.e2e-spec.ts` | yes |
| AC-3 duplicate, race | `test/auth-register.e2e-spec.ts`, `register-account.int-spec.ts` (sequential, concurrent, foreign P2002 not mapped), `register-account.spec.ts` | yes |
| AC-4 throttle | `attempt-throttle.spec.ts`, `attempt-counter.spec.ts`, `identity-config.spec.ts`, `test/auth-register-throttle.e2e-spec.ts`, `register-account.spec.ts` | yes |
| AC-5 all-or-nothing | `register-account.int-spec.ts` (five failing write steps, no rows, counter restored), `register-account.spec.ts`, `registration.controller.spec.ts` | yes |
| AC-6 timezone | `time-zone.spec.ts`, `test/auth-register.e2e-spec.ts`, `users-time-zone-migration.int-spec.ts` | yes |

## Findings

Status of v1's findings:

| # | Severity | Part | File:line | Finding | Fix / status |
| - | -------- | ---- | --------- | ------- | ------------ |
| F1 | Blocking (`test_gap`) | Correctness / test isolation | `test/auth-register.e2e-spec.ts:72-79` | The 201 test registered a user and never tracked it. | **resolved**: it now registers a `uniqueTestEmail()` and calls `userByEmailNormalized(email)` after the request. The assertions are unchanged. tests.md v3 swept the other registration tests, and each one tracks its user. A full e2e + int run left the row counts unchanged. |
| F2 | Low | Scope | `README.md:74` | The added `THROTTLE_KEY_SECRET` line belongs to US-01-12-api, not this story. | **still open**, non-blocking. It is accurate. Keep it with a note at acceptance, or move it to a separate docs change. |
| F3 | Low | Readability | `src/workflows/registration/register.request.dto.ts:27-28` | The `@ApiProperty` `pattern` repeats `EMAIL_PATTERN` (`identity/domain/email.ts:7`) by hand. | **still open**, non-blocking. implementation.md v3 explains it was left as is: `EMAIL_PATTERN.source` would emit `\/` and change `openapi.json`. This is acceptable. `openapi.e2e-spec.ts` pins the document, so a drift in the published pattern would fail a test. A drift between the two regexes would not. |
| F4 | Low | Artifact accuracy | `tests.md` Tests table, migration row | It said `23503`, but the test asserts `23001`. | **resolved**: the row now says `23001`. |
| F5 | Info | Readability | `test/support/throttle-policy.ts`, `attempt-counter.spec.ts` | Casts that `ThrottlePolicy.account` made necessary are no longer needed, because the field is optional now. | **still open**, non-blocking. tests.md v3 kept these files unchanged on purpose. A later test edit can drop the casts. |

No new findings. Security review (unchanged from v1, because the production code is unchanged):

- The endpoint is public, as specified. `X-Client-Ip` is read only through `clientKeyFrom`.
- Argon2id hashing happens outside the transaction. The password is never trimmed or logged.
- The outbox payload is `{ userId }` plus a locale.
- No PII appears in the logs.
- Only a `P2002` on `email_normalized` maps to `409`.
- Data lives in the `app` schema only, and the migration is additive.
- No secrets were added.
- `verify` now accepts `gen 0`. Revocation still holds through the guard's generation equality check.

## Promote

Settled by this story (spec "Open points → Promote") for later stories. These items are unchanged from v1.

- **P1**: `apps/api/docs/api-patterns.md` §9 "Attempt throttling". Append the bullet:
  `- A policy may declare only the \`client\` scope (\`ThrottlePolicy.account\` is optional; \`scopesOf(policy)\` gives the scopes in lock order). \`reserve\`, \`clearAfterSuccess\` and \`release\` touch only declared scopes. Use it when no per-account key exists (registration, US-01-03-api); never use a constant account key, which serializes every request on one row.`
- **P2**: `apps/api/docs/api-patterns.md` §7 "HTTP pipeline and errors". Replace the bullet starting "A length bound counts UTF-16 units" with:
  `- A length bound counts UTF-16 units (\`string.length\`) with \`MinUtf16Length\` / \`MaxUtf16Length\` from \`src/common/utf16-length.ts\` (codes \`min_length\` / \`max_length\`; a non-string fails). \`class-validator\`'s \`@MinLength\` / \`@MaxLength\` count code points and are not used for bounds mirrored in Zod (US-01-03-api).`
- **P3**: `apps/api/docs/api-patterns.md` §1 "Unit of Work and transactions". Append the bullet:
  `- A cross-module workflow is a module under \`src/workflows/<name>/\` that owns its controller, request/response DTOs and the use case class. It imports other modules only through their \`contracts/\` (its \`*.module.ts\` may import the module classes) and passes one \`tx\` to each contract call. Module contracts expose application services, never repositories (US-01-03-api, \`workflows/registration\`).`
- **P4**: `apps/api/docs/api-patterns.md` §6 "Persistence naming and logging". Append the bullet:
  `- A foreign key across module tables (e.g. \`memberships.user_id\` → \`users\`) is allowed in \`schema.prisma\`, \`ON DELETE RESTRICT\` unless the spec says otherwise; the back-relation field it forces on the other model is schema-only, and neither module's code reads the other's relation (US-01-03-api).`
- **P5**: `apps/api/docs/api-patterns.md` §8 "Authentication of protected routes". Append the bullet:
  `- A new user's first session carries \`generation 0\` (\`users.session_generation\` starts at 0, ADR-010), so \`AccessTokenIssuer.verify\` accepts any integer \`gen >= 0\`; revocation stays the guard's equality check against the session row and the user's current generation (US-01-03-api).`
- **P6**: `apps/api/docs/api-patterns.md` §3 "Test levels and files". Append the bullet:
  `- A test that makes the API create a user tracks it for cleanup (\`userByEmailNormalized\` or \`trackUser\`), so \`cleanIdentity()\` also removes its sessions, memberships, workspaces and outbox events; nothing it wrote may stay in \`archipelago_test\` (US-01-03-api).`

## For the human

- **Where to look in the diff:**
  - `src/workflows/registration/register-account.ts`: the UoW boundary and when `abandon` runs.
  - `identity/application/attempt-throttle.ts`: the optional-scope change shared with sign-in.
  - `identity/infrastructure/prisma-account-repository.ts`: the P2002 shape check.
  - `jose-access-token-issuer.ts:50`: `gen >= 0`.
  - The migration.
- **Test DB clean-up.** The 13 users leaked by earlier runs are still in `archipelago_test`, with their workspaces, memberships and outbox events. This review ran no destructive command and created no new rows. A human must remove them, e.g. with `pnpm db:reset` or a targeted delete.
- **Deploy order.** Do not deploy this story without US-01-06-api. Until then, `identity.user_registered` events end `FAILED` with no handler.
- **US-01-03-web must send `X-Client-Ip`.** Without it, every visitor shares the `unknown` throttle bucket (spec Open point; D-01-16).
- **Legacy users.** They have `terms_accepted_at = NULL`. US-01-16-api must set it on the Google path.
- **Stored timezone.** `timeZone` is stored as sent. EPIC-06 must resolve it through the same `Intl` call.
- **F2 and F3** are left to your call at acceptance (see Findings).
