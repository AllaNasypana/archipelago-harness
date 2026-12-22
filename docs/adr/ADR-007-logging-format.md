# ADR-007 — Logging format

- **Status:** Accepted (2026-11-12). Amended 2026-12-21 (owner, BRD D66): the BFF logs in the
  same format, see Amendment
- **Deciders:** project owner
- **Related:** AGENTS.md §5 (project-wide conventions; open when this ADR was written), §7 (what is never logged); BRD NFR-004;
  `apps/api/docs/api-patterns.md` §4; EPIC-01 backlog Open questions (first needed by
  US-00-02-api)

## Context

The outbox (US-00-02-api) must log failures without the email body, links, tokens or recipient
(AC-5), and later stories log abuse telemetry and auth events. Production runs on one VPS with
Docker Compose (AGENTS.md §2), which collects container stdout. No format, logger or field policy
exists.

## Options

|       | Option                                   | For                                                        | Against                                              |
| ----- | ---------------------------------------- | ---------------------------------------------------------- | ---------------------------------------------------- |
| **A** | NestJS `ConsoleLogger` with `json: true` | Built in, no dependency; one JSON line per entry to stdout | No built-in redaction; per-request context is manual |
| **B** | pino via `nestjs-pino`                   | Fast; `redact` paths; request context                      | Two new dependencies to approve and maintain         |
| **C** | Plain-text console logs                  | Readable locally                                           | Hard to search or parse in production                |

## Decision

**Option A.**

- `apps/api` logs through the NestJS `Logger` backed by `ConsoleLogger` with `json: true`, one
  JSON object per line on stdout. Docker collects it; no log shipping in MVP.
- **Message:** a short constant description (`outbox event delivery failed`), never interpolated
  with data. Data goes in fields.
- **Allowed fields:** `level`, `timestamp` (ADR-006 format), `context` (class or module),
  `message`, and an allowlist of non-sensitive identifiers and facts: entity IDs (`userId`,
  `workspaceId`, `eventId`, ADR-005), `requestId`, `eventType`, `attempt`, `durationMs`, `status`,
  and an error class / code. A new field name is added to the allowlist by the story that needs
  it, in api-patterns.
- **Never logged** (AGENTS.md §7, NFR-004): passwords, access / refresh tokens, session
  identifiers, verification / reset tokens, links containing them, OAuth codes and ID tokens,
  email addresses, names, email bodies, Reflection text, request bodies. Errors from external
  systems (SMTP, Prisma) are logged by class and code, not by their raw message, because messages
  can echo input.
- **Levels:** `error` (needs attention: a terminal failure), `warn` (recovered or retried
  failure), `log` (lifecycle events), `debug` / `verbose` off in production.
- Each story that logs sensitive-adjacent data has a test that captures the output and asserts the
  forbidden values do not appear.
- Scope: `apps/api`. `apps/web` follows the same never-logged list; its format is decided when the
  BFF first logs.

## Amendment (2026-12-21, owner, BRD D66)

The Decision stands; its scope widens to the BFF. The last clause of **Scope** ("its format is
decided when the BFF first logs") is replaced by this:

- A log line written by the BFF (the server code of `apps/web`) has the same structured format as
  `apps/api`: one JSON object per line on stdout, a constant message, the allowed fields and the
  levels above, and the same never-logged list.
- No code changes now: `apps/web` writes no log line today (web-patterns §7). The first story
  that adds one implements this format and has the test the Decision asks for.

## Consequences

- US-00-02-api AC-5 and later abuse-telemetry stories (US-01-12-api) follow this.
- api-patterns §4 drops "logging format" and points here.
- Switching to pino later needs a new ADR; the field policy stays.
