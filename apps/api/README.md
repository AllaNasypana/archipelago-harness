# @archipelago/api

NestJS **modular monolith** for Archipelago: the single authority for authentication,
authorization and business rules. It is private — only the Next.js BFF
([`apps/web`](../web/README.md)) calls it, through the generated `@archipelago/api-client`.

Read first: root [`AGENTS.md`](../../AGENTS.md) §3–7, then the local [`AGENTS.md`](AGENTS.md)
(structure, backend rules) and [`docs/api-patterns.md`](docs/api-patterns.md). This file is an
overview for people; where it and `AGENTS.md` disagree, `AGENTS.md` wins.

## Architecture

REST API under `/api/v1`, documented with OpenAPI (`@nestjs/swagger`); request DTOs are validated
with `class-validator`. ESM (`"type": "module"`).

```text
src/
├── main.ts, app.module.ts       # bootstrap + composition root
├── modules/<module>/            # one business capability each
│   ├── contracts/               # what other modules may use
│   ├── application/             # use cases, ports
│   ├── domain/                  # entities, invariants — no NestJS/Prisma/HTTP
│   ├── infrastructure/          # Prisma adapters, external implementations
│   └── presentation/            # controllers, request/response DTOs
├── workflows/<workflow>/        # cross-module use cases in one transaction
├── infrastructure/
│   ├── database/                # Prisma client (generated/ is git-ignored) + Unit of Work
│   ├── outbox/                  # transactional outbox
│   ├── email/                   # email port + SMTP adapter (Mailpit locally)
│   └── logging/                 # JSON logger (ADR-007)
└── common/                      # technical cross-cutting concerns only
```

Which modules and workflows exist or are planned: [module map](../../docs/architecture/module-map.md).

Rules in short:

- Other modules are reached only through their `contracts/`; never import another module's
  `infrastructure/`, repositories, Prisma models or domain entities.
- Module dependencies are one-way; no `forwardRef()` to hide cycles.
- External side effects (email) run after commit via the outbox.

## Database (Prisma 7)

- Owns PostgreSQL schema **`app`** only, connecting as `app_user`; it never touches schema `bff`.
- Schema: `prisma/schema.prisma`; migrations: `prisma/migrations/`; config: `prisma.config.ts`
  (Prisma CLI only; reads `DATABASE_URL` from `.env`). The app reads `DATABASE_URL` through
  `@nestjs/config` and refuses to start unless it names user `app_user` and `?schema=app`.
- The client is generated into `src/infrastructure/database/generated/prisma`.
- Models and migrations are added per approved story. Migrations need a task-appropriate review
  (AGENTS.md §7).

```bash
cp .env.example .env          # set APP_DB_PASSWORD from the root .env
# The API refuses to start when a key of .env.example is missing: compare an existing .env after
# pulling (THROTTLE_KEY_SECRET: openssl rand -base64 48; GOOGLE_*: placeholders work locally).
pnpm prisma:generate
pnpm exec prisma migrate deploy   # apply the committed migrations
pnpm exec prisma migrate dev      # create a migration after a schema change (in a story)
```

## Commands

Run from this folder or with `pnpm --filter @archipelago/api <script>`:

| Command                                           | What it does                                           |
| ------------------------------------------------- | ------------------------------------------------------ |
| `pnpm dev`                                        | Watch mode on http://localhost:3001 (`PORT` overrides) |
| `pnpm build` / `pnpm start:prod`                  | Compile to `dist/` / run the build                     |
| `pnpm lint`                                       | oxlint (type-aware)                                    |
| `pnpm typecheck`                                  | `tsc --noEmit`                                         |
| `pnpm test` / `pnpm test:watch` / `pnpm test:cov` | Vitest unit tests (no database)                        |
| `pnpm test:int`                                   | Integration tests `*.int-spec.ts` (needs `pnpm db:up`) |
| `pnpm test:e2e`                                   | Vitest e2e (`vitest.config.e2e.ts`, needs `db:up`)     |
| `pnpm prisma:generate`                            | Generate the Prisma client                             |
| `pnpm openapi:generate`                           | Regenerate `openapi.json` and `packages/api-client`    |

Testing expectations: unit tests for business rules; integration tests for Prisma transactions,
authorization, sessions and outbox (AGENTS.md §6).

Setup of Docker, env files and the database is in the [root README](../../README.md#getting-started).
