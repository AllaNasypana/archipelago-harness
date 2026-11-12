---
artifact_type: implementation_report
story: US-00-02-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-11-12T17:44:50Z
produced_by: nest-implementor
inputs:
  - { path: docs/stories/epic-00/US-00-02-api/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-02-api/spec.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-02-api/plan.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-02-api/tests.md, version: 1 }
  - { path: docs/stories/epic-01/decisions.md, version: 6 }
  - { path: AGENTS.md, commit: ae6b8e9275f2 }
  - { path: apps/api/AGENTS.md, commit: e417318873ab }
  - { path: apps/api/docs/api-patterns.md, commit: e417318873ab }
---

## Changes

All paths under `apps/api/`; plan rows in brackets.

| File | Change | AC |
| --- | --- | --- |
| `package.json`, `../../pnpm-lock.yaml` | `nodemailer` 10.3.1 exact pin, no `@types` [23] | AC-5 |
| `prisma/schema.prisma`, `prisma/migrations/20261112174302_add_outbox_events/migration.sql` | enums, `OutboxRecord` -> `app.outbox_events`, 2 indexes [7, 8] | AC-1, AC-3, AC-4 |
| `src/infrastructure/outbox/outbox-event-rules.ts`, `error-description.ts`, `outbox-settings.ts` | stubs replaced [4-6] | AC-2, AC-3, AC-6, AC-7 |
| `src/infrastructure/outbox/prisma-outbox.ts` | enqueue in caller's tx [10] | AC-1, AC-2, AC-6 |
| `src/infrastructure/outbox/outbox-records.ts` | claim SQL (`FOR UPDATE SKIP LOCKED`) and fenced outcome writes [11] | AC-3, AC-4 |
| `src/infrastructure/outbox/outbox-handler-registry.ts` | `DiscoveryService` registry [12] | AC-3 |
| `src/infrastructure/outbox/outbox-processor.ts`, `outbox-poller.ts`, `outbox.module.ts` | processing, poller, wiring [13-15] | AC-1, AC-3, AC-4, AC-7 |
| `src/infrastructure/email/email-config.ts`, `smtp-email-sender.ts`, `email.module.ts` | config parsing, nodemailer sender, module [16-18] | AC-5 |
| `src/infrastructure/logging/json-logger.ts`, `src/main.ts` | ADR-007 JSON logger [19, 20] | AC-7 |
| `src/app.module.ts`, `.env.example` | import modules, SMTP placeholders [21, 22] | AC-5 |
| `test/support/test-database-url.ts`, `test-database.global-setup.ts`, `test-database.setup.ts`, `vitest.config.integration.ts`, `vitest.config.e2e.ts` | `archipelago_test` derivation, create+migrate, fail-closed guard [28-32] | AC-1, AC-3-AC-7 |
| removed `.gitkeep` in `infrastructure/email`, `infrastructure/outbox` | folders hold files [18] | - |

## Deviations from the plan

- none in design. The migration was created with `prisma migrate dev` (no fallback to `migrate diff`). Prisma emitted unqualified names (`"outbox_events"`); they land in `app` through the role `search_path`.
- Local `apps/api/.env` (git-ignored) got `SMTP_URL` and `EMAIL_FROM` appended so int/e2e run.

## Green run

- `pnpm --filter @archipelago/api prisma:generate` exit 0.
- `pnpm lint`, `pnpm typecheck` (root, all packages) exit 0.
- `pnpm test`: api 13 files / 93 tests passed; web 8 / 76 passed.
- `pnpm --filter @archipelago/api test:int`: 6 files / 24 tests passed.
- `pnpm --filter @archipelago/api test:e2e`: 1 / 1 passed (run after test:int).
- `pnpm --filter @archipelago/api build` exit 0. `prettier --check` clean.
- `prisma migrate status`: up to date on dev (`archipelago`) and on `archipelago_test`.
- Dev DB `archipelago`: 0 `test.%` rows. Test files' SHA-256 match `tests.md`.

## Notes for review

- `prisma migrate diff --from-migrations` needs `datasource.shadowDatabaseUrl` in Prisma 7; not run (migrate dev already verified drift-free; status is up to date).
- `archipelago_test` keeps 1 leftover `test.%` row after the run (tests only clean in `beforeEach`).
- Reclaim log `attempt` is the expired claim's attempt (`attempts - 1`); the plan/spec did not fix it.
- `JsonLogger.getJsonLogObject` needs `as unknown as` because the base type fixes `timestamp: number` and `pid`.
- Prisma migration is the repo's first: AGENTS.md §7 review applies. Applied only to local databases.
- No CI exists (`.github/workflows` empty); all checks ran locally. Not run: `pnpm build` for web.
