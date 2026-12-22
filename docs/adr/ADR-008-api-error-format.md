# ADR-008 — API error format

- **Status:** Accepted (2026-11-13)
- **Deciders:** project owner
- **Related:** AGENTS.md §5 (project-wide conventions; open when this ADR was written); `apps/api/docs/api-patterns.md` §4;
  `apps/web/docs/web-patterns.md` §7 (BFF → browser contract); BRD BR-005 (no account
  enumeration); EPIC-01 backlog Open questions (first needed by US-01-01-api)

## Context

US-01-01-api is the first story with a business error the caller must recognise
(invalid credentials). Every later endpoint returns validation, not-found, conflict and
rate-limit errors. The BFF maps NestJS errors in one place (`lib/api`, web-patterns §7) into
`{ code, fieldErrors? }` with i18n keys; it needs a stable, machine-readable NestJS body. NestJS's
default body (`{ statusCode, message, error }`, with `message` an English string or an array of
`class-validator` messages) is neither stable nor safe to show.

## Options

|       | Option                                                   | For                                                                    | Against                                                                  |
| ----- | -------------------------------------------------------- | ---------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| **A** | Own body `{ code, fieldErrors? }`, same shape as the BFF | Simple `lib/api` mapper; codes double as i18n keys; one OpenAPI schema | Not a published standard                                                 |
| **B** | RFC 9457 `application/problem+json` + `code` extension   | Standard; tooling understands it                                       | Extra fields (`type`, `title`, `detail`) invite English text and leakage |
| **C** | NestJS default body                                      | No work                                                                | English messages, unstable shape, validation messages leak rule wording  |

## Decision

**Option A.**

- Every non-2xx response from `apps/api` has the body

  ```ts
  type ApiError = {
    code: string; // stable snake_case machine code, e.g. 'invalid_credentials'
    fieldErrors?: Record<string, string[]>; // DTO property → error codes
  };
  ```

  No `message`, no translated text, no stack trace, no internal detail. The HTTP status keeps its
  meaning.

- **Status → typical code:** `400 validation_failed` (with `fieldErrors`), `401` for
  authentication failures (`invalid_credentials`, `session_invalid`), `403 forbidden`,
  `404 <resource>_not_found`, `409` for conflicts (`email_already_registered`), `422` for a
  business rule refusing a valid request, `429 rate_limited`, `500 internal_error`.
- **Validation:** one global `ValidationPipe` with explicitly configured options (`whitelist`,
  `forbidNonWhitelisted`, `transform`) and an `exceptionFactory` that turns `class-validator`
  results into `400 validation_failed` with `fieldErrors` = property → constraint codes in
  snake_case (`is_email`, `max_length`); nested properties use dot paths.
- **Mapping:** one global exception filter in `src/common/` renders `ApiError`. Domain errors are
  plain classes carrying a `code`; the presentation layer maps them to a status. Unknown errors
  become `500 internal_error` and are logged per ADR-007 with the error, never the request body.
- **Enumeration (BR-005):** where an outcome must not reveal account existence, every such case
  returns the same status and the same `code` with no `fieldErrors`.
- **OpenAPI:** one `ApiError` schema, referenced by every endpoint's error responses with the
  codes it can return.
- **401 is split by `code` (owner-approved 2026-11-13).** NestJS answers both a failed sign-in and a
  dead session with `401`. `apps/web` maps `ApiError` to `BffError` in `lib/api` and keys on
  `code`: only `session_invalid` means "session ended" (web-patterns §7: clear client state,
  redirect to Session Expired; _noted:_ only the BFF's `session_missing` goes to Login, D-01-24,
  D-01-25); `invalid_credentials` reaches the sign-in form as a form-level error. When
  accepted, web-patterns §7's "`401` → session ended" is narrowed to `code: 'session_invalid'`.
  The alternative was a non-401 status for a failed sign-in; it was not chosen because 401 is the
  HTTP meaning of "authentication failed". _2026-11-15, D-01-24 (US-01-04-api):
  `session_expired` (lifetime limit reached) also means "session ended"._

## Consequences

- US-01-01-api adds the filter, the `ValidationPipe` configuration and `ApiError` to OpenAPI;
  later stories add only their codes.
- e2e tests assert status and `code` (and `fieldErrors` keys), never message text.
- web-patterns §7 and api-patterns §4 are updated by the first story that uses this ADR
  (US-01-01-api / US-01-01-web), as Promote items at their acceptance.
