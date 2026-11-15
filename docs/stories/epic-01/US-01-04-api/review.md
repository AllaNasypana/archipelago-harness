---
artifact_type: review
story: US-01-04-api
layer: api
version: 1
status: APPROVED
verdict: PASS
updated_at: 2026-11-15T09:12:33Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-01/US-01-04-api/story.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-04-api/spec.md, version: 1 }
  - { path: docs/stories/epic-01/US-01-04-api/plan.md, version: 1 }
  - { path: docs/stories/epic-01/US-01-04-api/tests.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-04-api/implementation.md, version: 2 }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/api/AGENTS.md, commit: 0fd0c70ac820 }
  - { path: apps/api/docs/api-patterns.md, commit: 1963cf3db0b5 }
  - { path: docs/adr/ADR-006-date-time-handling.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-007-logging-format.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-008-api-error-format.md, commit: d62ca60c074a }
  - { path: docs/adr/ADR-010-session-generation.md, commit: d62ca60c074a }
---

# US-01-04-api — Review

Diff: `git diff fdace9f` plus untracked files, limited to `apps/api`, `packages/api-client`. `README.md`
and `docs/workflow/*` are not story code and were not reviewed. `decisions.md` D-01-24 was read
only to quote Promote texts.

## Verdict

PASS. Every check passes when I run it. Each AC-1…AC-7 has a passing test that asserts it. All 14
hashes match `tests.md`. I found no blocking correctness, boundary or security problem.

## Checks

Run from the repository root on 2026-11-15, serially, on the uncommitted working tree.

| Command | Exit | Result |
| ------- | ---- | ------ |
| `pnpm db:up` | 0 | postgres + mailpit healthy |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | Prisma Client 7.10.1 generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | generated |
| `pnpm --filter @archipelago/api lint` | 0 | oxlint clean |
| `pnpm --filter @archipelago/api typecheck` | 0 | clean |
| `pnpm --filter @archipelago/api test` | 0 | 399 passed (32 files) |
| `pnpm --filter @archipelago/api test:int` | 0 | 95 passed (14 files) |
| `pnpm --filter @archipelago/api test:e2e` | 0 | 115 passed (7 files) |
| `pnpm --filter @archipelago/api build` | 0 | `nest build` ok |
| `pnpm --filter @archipelago/web typecheck` | 0 | `next typegen && tsc` clean against the regenerated client |
| `pnpm turbo run lint typecheck test build` | 0 | 12/12 tasks (web: 722 tests passed, build ok) |
| `pnpm --filter @archipelago/api openapi:generate`, then compare `git diff packages/api-client` before/after | 0 | identical: no drift |
| `grep -rn "isCurrent\|SessionReference" apps/api/src apps/api/test` | 1 | no hits (as the plan requires) |
| `shasum -a 256` on the 14 files in `tests.md` | — | all 14 match |

## AC coverage

| AC | Test | Passing |
| -- | ---- | ------- |
| AC-1 rotation, `no-store`, deadline unchanged, `last_activity_at = now`, new tokens work, used token `session_invalid` while the session stays valid | `test/auth-refresh.e2e-spec.ts` "rotation (AC-1)" (3); `refresh-session.spec.ts` success; `auth.controller.spec.ts` ISO mapping; `crypto-refresh-token-generator.spec.ts` hash; `prisma-session-repository.int-spec.ts` `rotate` match (only hash + activity written) | yes |
| AC-2 concurrent refresh, exactly one wins, no revoke | `prisma-session-repository.int-spec.ts` "two concurrent rotations" (real Postgres, `Promise.all` of two transactions); `auth-refresh.e2e-spec.ts` "concurrency (AC-2)" `[200, 401]`, winner's tokens work; `refresh-session.spec.ts` `rotateResult = false` → invalid | yes |
| AC-3 absolute limit at `T − 1 ms` / `T`, both paths | `session-lifetime.spec.ts` boundaries; `auth-refresh.e2e-spec.ts` "absolute limit"; `session-guard.e2e-spec.ts` absolute case; `authenticate-access-token.int-spec.ts` seeded deadline; unit cases in `refresh-session.spec.ts`, `authenticate-access-token.spec.ts`, `session.guard.spec.ts` | yes |
| AC-4 idle limit at `L + 7 d − 1 ms` / `L + 7 d`, refresh restarts idle, guard never writes | `session-lifetime.spec.ts`; `auth-refresh.e2e-spec.ts` "idle limit" (restart included); `session-guard.e2e-spec.ts` idle case asserts `last_activity_at` still `L` | yes |
| AC-5 everything else `session_invalid`, invalid over expired | `auth-refresh.e2e-spec.ts` unknown / revoked / replaced / older generation / two precedence cases; `session-guard.e2e-spec.ts` revoked-at-limit and bumped-generation-at-limit, existing tampered / mis-signed / `exp`-passed cases; `authenticate-access-token.int-spec.ts` `sub` and `gen` mismatch on a real JWT; unit precedence cases | yes |
| AC-6 body validation `400 validation_failed`, no session change | `refresh-session.request.dto.spec.ts` (1024 / 1025 ASCII and UTF-16, untrimmed, `is_string`, missing, extra); `auth-refresh.e2e-spec.ts` field errors, raw bodies, extra property leaves the row untouched, 1024 chars → `401`. "Not read" is by construction (plan F6). | yes |
| AC-7 no log line, no secret in output | `auth-refresh.e2e-spec.ts` "logging (AC-7)": `entries()` empty and `raw()` contains no refresh token, its SHA-256 hex, access token or session id across `200`, `401` expired, `401` invalid, `400` and guard `session_expired` | yes |

**The two tests corrected at TEST_FIRST re-entry still test the intended behaviour.**

- `test/support/identity-fakes.ts`: only the dead `isCurrent` and the `SessionReference` import
  were removed. `FakeSessionRepository` follows the new port (`findById`,
  `findByRefreshTokenHash`, `rotate`, `failure`). The `hash:${token}` fake lets
  `refresh-session.spec.ts` prove that the lookup uses the hash of the sent token.
- AC-7 e2e timeline: the guard JWT is now issued at `limit − 1 ms` and used at `limit`. The JWT is
  still within its 900 s `exp`, so the guard reaches `sessionState`. The `session_expired`
  assertion then proves the lifetime path, not the JWT `exp` path. This is the same pattern as
  `session-guard.e2e-spec.ts`. The secret list and the empty-entries assertion are unchanged.

## Security review (focus items)

| Item | Finding |
| ---- | ------- |
| Atomic conditional rotation | `rotate` = `updateMany WHERE id AND refresh_token_hash = current AND revoked_at IS NULL`, checks `count === 1` (`prisma-session-repository.ts:50-55`). Under READ COMMITTED the loser waits for the row lock and re-evaluates the `WHERE` → 0 rows → `SessionInvalidError`. Proven against Postgres. `absolute_expires_at` and `generation` are never written. |
| Generation check | Guard: claims `sub` and `gen` vs row, then `sessionState` compares the row `generation` with `users.session_generation`. Refresh: `sessionState` on the snapshot. `rotate` does not re-check generation; it relies on the ADR-010 invariant "a bump revokes open rows in the same transaction". That reliance is stated in the port's doc comment (F4) and goes to Promote P3. |
| Boundary semantics | `at >= absoluteExpiresAt` and `at >= lastActivityAt + IDLE_LIFETIME_MS` on epoch ms (`session-lifetime.ts:24-25`). `−1 ms` / exact cases are tested at unit, int and e2e level. |
| Invalid over expired | `revoked` or a generation mismatch returns `invalid` before any limit check. The guard's claim mismatches throw before `sessionState`. Tested in unit and e2e on both paths. |
| Raw SQL join | `$queryRaw` tagged template. The `WHERE` fragment is a `Prisma.sql` tagged fragment, so `sessionId` and `hash` are bound parameters, not concatenated. Schema-qualified `app.auth_sessions` / `app.users`, so the query never touches `bff`. A non-UUID `sid` can only come from a validly signed JWT; a bad `::uuid` cast fails closed (guard catch-all → `session_invalid`). |
| Logging | The refresh handler and use case log nothing. `AuthController.logger` is used only by sign-in. Covered by the AC-7 capture. No new allowlisted field. |
| `Cache-Control: no-store` | `@Header` on `refresh`; asserted in e2e and OpenAPI. |
| Guard catch-all | `catch (error)`: `SessionExpiredError` → `session_expired`, anything else → `session_invalid` (fails closed). The existing "database down → session_invalid" unit case is kept. |
| Credential source | Refresh takes no id from the request; the session and user come only from the row matching the token hash. The token is hashed as received, untrimmed. |

## Findings

| # | Severity | Part | File:line | Finding | Fix |
| - | -------- | ---- | --------- | ------- | --- |
| 1 | non-blocking (pre-existing, outside this story) | Security | `apps/api/src/modules/identity/presentation/auth.controller.ts` (`signIn` handler) | Refresh and `getAccount` declare `Cache-Control: no-store`, but the sign-in `200` does not, and it returns the same token pair. `grep -rn -i cache-control apps/api/src` finds only `auth.controller.ts:101` (refresh) and `account.controller.ts:24`. Not introduced here, and the BFF calls it server-to-server, so not blocking. | Raise to the owner as a follow-up (a sign-in contract change, outside this story's scope: spec "Out of scope"). |
| 2 | non-blocking | Readability | `apps/api/src/modules/identity/presentation/session.guard.ts:18` | The doc comment is one line of about 140 characters; neighbouring comments wrap near 100. | Wrap on a later touch. |
| 3 | non-blocking | Contract / docs | `docs/adr/ADR-010-session-generation.md:46-51` | Besides the guard sentence that the plan's P3 names, the ADR-010 "BFF" bullet ("on `401 session_invalid` the BFF ends its local session") is also out of date under D-01-24. | Included in P3 below. |
| 4 | non-blocking | Correctness (accepted risk) | `apps/api/src/modules/identity/application/refresh-session.ts:44-57` | The access JWT is signed after the rotation commits. If signing throws or the response is lost, the client keeps only a used token and its next refresh is `session_invalid`. This is accepted by spec C3 ("Lost credentials after commit"). | None. Listed for US-01-15-web (P5). |

There are no blocking findings, so no earlier review findings need re-checking (this is review v1).

## Promote

To be applied verbatim at HUMAN_ACCEPTANCE (`human-gates.md`). P3 and P4 change Accepted ADRs,
so each needs the owner's **explicit choice between option (a) and option (b)**. They are not
applied by approving the story alone.

**P1 — `apps/api/docs/api-patterns.md` §8 "Authentication of protected routes".** Replace the
bullet "- Any guard failure is `401 session_invalid`. Authorization of the resource itself is
still the owning module's job." with:

```markdown
- A session past its 30-day absolute or 7-day idle limit is `401 session_expired`; any other guard
  failure is `401 session_invalid`; invalid wins when both hold (D-01-24, US-01-04-api).
  Authorization of the resource itself is still the owning module's job.
- Session lifetime rules live in the pure `domain/session-lifetime.ts` `sessionState`, never in
  SQL: the adapter reads the session row and the user's `sessionGeneration` with one statement
  and filters by no limit (US-01-04-api).
```

**P2 — `apps/web/docs/web-patterns.md` §7 "Error format: BFF → browser".** The owner may defer this
to US-01-15-web's HUMAN_ACCEPTANCE: until then the web never receives `session_expired` (spec
"No interim web impact"). Replace the sentence "Only `code: 'session_invalid'` means \"session
ended\": clear client state and redirect to login." with:

```markdown
Only `code: 'session_invalid'` or `code: 'session_expired'` means "session ended": clear client state and redirect to login (D-01-24).
```

(The §11 lines about `getAccount` probing on `session_invalid` belong to US-01-15-web's design.
They are not part of this promote.)

**P3 — `docs/adr/ADR-010-session-generation.md` (Accepted). The owner picks one.**

- **Option (a), text change.** In "Decision → Guard", replace "Any failure → `401 session_invalid`
  (ADR-008). The absolute and idle limits are added to this check by US-01-04-api." with:

  ```markdown
  A session past its absolute or idle limit → `401 session_expired`; any other failure →
  `401 session_invalid` (ADR-008; amended by D-01-24, US-01-04-api). The limits are decided in the
  domain from the same single read, not in SQL.
  ```

  In "Decision → Refresh", replace "rotate the token" with "rotate the token with one conditional
  update (current hash, row not revoked)". Replace "on `401 session_invalid` the BFF ends its local
  session" with "on `401 session_invalid` or `401 session_expired` the BFF ends its local session".
  Append to Decision:

  ```markdown
  - **Invariant:** every `sessionGeneration` bump revokes the user's open sessions in the same
    transaction; refresh rotation relies on it (US-01-04-api). US-01-10-api and the Google
    sign-in stories must keep it.
  ```

- **Option (b), dated note, body unchanged.** Insert under the Status line:

  ```markdown
  - **Amended in part (2026-11-15) by D-01-24 (US-01-04-api):** a session past its absolute or
    idle limit is `401 session_expired` from the guard and refresh; the BFF treats it like
    `session_invalid`. Refresh rotation relies on the invariant that every `sessionGeneration` bump
    revokes the user's open sessions in the same transaction.
  ```

**P4 — `docs/adr/ADR-008-api-error-format.md` (Accepted), "401 is split by `code`" paragraph. The
owner picks one.**

- **Option (a), text change.** Replace "only `session_invalid` means \"session ended\"" with
  "only `session_invalid` or `session_expired` (D-01-24) means \"session ended\"".
- **Option (b), dated note.** Append to that paragraph: "_2026-11-15, D-01-24 (US-01-04-api):
  `session_expired` (lifetime limit reached) also means \"session ended\"._"

ADR-008's code list is "typical", so `session_expired` itself needs no ADR change.

**P5 — hand-off notes for US-01-15-web.** These are not conventions, so they do not go into a
patterns file. Record them where that story's work will read them: `story-orchestrator` passes
them to `backlog-sync` for `docs/stories/epic-01/US-01-15-web/story.md` "Notes", or the
US-01-15-web clarification takes them in. Text:

```markdown
- From US-01-04-api: `sessionExpiresAt` is only the 30-day absolute cap. The real end is
  `min(absoluteExpiresAt, lastActivityAt + 7 days)`; never schedule the end of a session from
  `sessionExpiresAt` alone.
- On a database outage the guard answers `401 session_invalid` (catch-all) but refresh answers
  `500 internal_error`; the BFF must not end a session on a refresh `500`.
- A used refresh token is `401 session_invalid` with no grace window; serialize refreshes per
  session. A response lost after rotation leaves the client with a dead token (C3).
- Both `session_invalid` and `session_expired` end the session (D-01-24).
```

## For the human

- **Look at:** `prisma-session-repository.ts` (`findSnapshot` raw join, `rotate`),
  `refresh-session.ts`, `session-lifetime.ts` `sessionState`, and the guard's `catch`.
- **Residual risk (F4):** rotation correctness depends on every future `sessionGeneration` bump
  also revoking open rows in the same transaction (US-01-10-api reset, Google sign-in). If a bump
  skipped the revoke, a racing refresh would answer `200` with tokens that are already dead (fails
  closed, but a defect). Make it explicit in ADR-010 (P3) or in those stories' specs.
- **Decisions for you:** P3 and P4, option (a) text change or (b) dated note; whether P2 lands now
  or with US-01-15-web; where P5 is recorded.
- **Follow-up (optional):** `Cache-Control: no-store` on the sign-in `200` (Finding 1, pre-existing).
  Old `auth_sessions` rows are not cleaned up (ADR-010, later operational task).
