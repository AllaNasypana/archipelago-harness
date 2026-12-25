# Archipelago

Personal-first web app for aligning invested time with chosen priorities through the loop
**Choose Focus → Invest Time → Reflect → Adjust**. Users organise Projects and Goals, pick the
Focus Goals of each week (up to 100, sharing 100% of planned attention), log time as
Contributions, track progress separately, compare plan vs. actual, and close each week with a
reflection and irreversible finalization.

The repository is also the reference project for an artifact-driven agentic SDLC: every change is
traced to approved requirements. Agents must read [`AGENTS.md`](AGENTS.md) first.

This file is for people: what the project is, where things are, how to run it. Rules for writing
code live in the `AGENTS.md` files; product rules live in `docs/product/` and `docs/epics/`.
Where this file and `AGENTS.md` disagree, `AGENTS.md` wins and this file has a bug.

## Documentation

| What                                                               | Where                                                                                                                        |
| ------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------- |
| Project-wide rules: architecture boundaries, conventions, security | [`AGENTS.md`](AGENTS.md)                                                                                                     |
| Rules per area                                                     | [`apps/api/AGENTS.md`](apps/api/AGENTS.md), [`apps/web/AGENTS.md`](apps/web/AGENTS.md), [`infra/AGENTS.md`](infra/AGENTS.md) |
| Established patterns                                               | [`api-patterns.md`](apps/api/docs/api-patterns.md), [`web-patterns.md`](apps/web/docs/web-patterns.md)                       |
| Business requirements (BRD) — resolves conflicts between sources   | [`docs/product/archipelago-business-requirements.md`](docs/product/archipelago-business-requirements.md)                     |
| Product requirements (PRD v1.2)                                    | [`docs/product/Archipelago_PRD_v1.2.md`](docs/product/Archipelago_PRD_v1.2.md)                                               |
| Epic specifications EPIC-01…11                                     | [`docs/epics/`](docs/epics/)                                                                                                 |
| Desktop mockups by epic (visual reference; specs win on conflict)  | [`docs/design/`](docs/design/README.md)                                                                                      |
| Architecture decisions (only `Accepted` ones bind)                 | [`docs/adr/`](docs/adr/)                                                                                                     |
| Modules, workflows and web features: what exists, what is planned  | [`docs/architecture/module-map.md`](docs/architecture/module-map.md)                                                         |
| Delivery workflow (stages, gates, artifacts)                       | [`docs/workflow/stages.md`](docs/workflow/stages.md)                                                                         |
| Story artifacts per epic (backlog, decisions, specs, reviews)      | [`docs/stories/`](docs/stories/)                                                                                             |
| Runbooks                                                           | [`docs/runbooks/`](docs/runbooks/): manual verification passes; operations runbooks come with EPIC-10 and EPIC-11            |

Precedence when documents disagree: BRD → epic → PRD (`AGENTS.md` §5.1); `AGENTS.md` holds no product rules.

## Status

EPIC-01 (authentication and onboarding), EPIC-02 (Projects), EPIC-03 (Goals), EPIC-04
(Contributions), EPIC-05 (progress tracking), EPIC-06 (Weekly Focus planning) and EPIC-07
(Alignment Dashboard) are delivered. EPIC-08…11 are specified and not started. The project-wide
conventions are decided (`AGENTS.md` §5), locale-aware date, number and plural formatting in the
web app included (ADR-020).

## Tech stack

- **Monorepo:** pnpm workspaces, Turborepo, TypeScript 6 (`strict`)
- **Web (`apps/web`):** Next.js 16 App Router + thin BFF, React 19, Tailwind CSS 4, shadcn/ui,
  TanStack Query, Zustand (UI state only), React Hook Form + Zod
- **API (`apps/api`):** NestJS 12 modular monolith, REST `/api/v1`, OpenAPI (`@nestjs/swagger`),
  `class-validator`, Prisma 7 + PostgreSQL
- **Tests:** Vitest in both apps, Testing Library in web
- **Local infrastructure:** Docker Compose — PostgreSQL 18, Mailpit (SMTP catcher)
- **CI:** GitHub Actions (`.github/workflows/ci.yml`)
- **Production (planned, EPIC-11):** one VPS with Docker Compose + Caddy

Exact versions are pinned in the `package.json` files and `pnpm-lock.yaml`. The stack and what
needs an ADR to change: `AGENTS.md` §2–3.

## Repository layout

```text
archipelago/
├── apps/
│   ├── web/                # Next.js UI + thin BFF (owns PostgreSQL schema `bff`)
│   │   ├── src/app/        # [locale]/ pages, api/ BFF route handlers
│   │   ├── src/features/   # one folder per product area
│   │   └── prisma/         # schema and migrations for `bff` only
│   └── api/                # NestJS modular monolith (owns PostgreSQL schema `app`)
│       ├── src/modules/    # one folder per business capability:
│       │                   #   contracts/ application/ domain/ infrastructure/ presentation/
│       ├── src/workflows/  # cross-module use cases in one transaction
│       ├── src/infrastructure/  # database (Prisma), outbox, email, logging
│       └── prisma/         # schema and migrations for `app` only
├── packages/
│   ├── api-client/         # OpenAPI-generated client, server-only
│   ├── shared/             # framework-independent utilities, shared validation vectors
│   └── config/             # shared TypeScript config
├── infra/docker/           # docker-compose.yml + DB init scripts
├── docs/                   # product, epics, design, adr, architecture, audits, workflow, stories, runbooks
├── scripts/harness.mjs     # delivery-harness state machine (the only writer of workflow state)
├── .claude/                # delivery-harness skills, commands, stage-runner agent, permissions
└── .github/workflows/      # CI
```

The structure rules are in `AGENTS.md` §4 and the app `AGENTS.md` files; the list of modules and
features is in the [module map](docs/architecture/module-map.md). A folder is created only when a
story needs it; folders that exist only as `.gitkeep` placeholders are not features.

## Prerequisites

- Node.js ≥ 24 (see `.nvmrc`)
- pnpm 10 (`corepack enable` or a global install)
- Docker Desktop (or another Docker engine with Compose v2)

## Getting started

```bash
# 1. Install dependencies
pnpm install

# 2. Create local env files and replace the placeholder passwords
cp .env.example .env
cp apps/api/.env.example apps/api/.env   # use APP_DB_PASSWORD from the root .env
cp apps/web/.env.example apps/web/.env   # use BFF_DB_PASSWORD from the root .env
# Each app validates its settings at startup and refuses to start when a key is missing:
# compare an existing .env with its .env.example after pulling.

# 3. Start PostgreSQL + Mailpit (waits until healthy)
pnpm db:up

# 4. Generate both Prisma clients
pnpm --filter @archipelago/api prisma:generate
pnpm --filter @archipelago/web prisma:generate

# 5. Apply the committed migrations (schema `app`, then `bff`)
pnpm --filter @archipelago/api exec prisma migrate deploy
pnpm --filter @archipelago/web exec prisma migrate deploy

# 6. Run web and api in watch mode
pnpm dev
```

Google sign-in needs a real OAuth client in both `.env` files; with the placeholders everything
else works and Continue with Google fails with its normal error message.

The web dev server runs on HTTPS (`next dev --experimental-https`): the session cookies are
`__Host-` + `Secure`, and Safari drops `Secure` cookies on `http://localhost`. The first start
creates a local certificate with mkcert and asks for the system password once to trust it, so run
`pnpm --filter @archipelago/web dev` in a terminal that time, then quit and reopen the browsers: a
running Chrome does not see the new certificate authority. The Google OAuth client must list
`https://localhost:3000/api/auth/google/callback` as an authorized redirect URI.

| Service           | URL                                      |
| ----------------- | ---------------------------------------- |
| Web (Next.js)     | https://localhost:3000                   |
| API (NestJS)      | http://localhost:3001                    |
| PostgreSQL        | `127.0.0.1:5432`, database `archipelago` |
| Mailpit UI / SMTP | http://127.0.0.1:8025 / `127.0.0.1:1025` |

Docker ports are bound to `127.0.0.1` only.

## Database

One PostgreSQL database, two isolated schemas (`AGENTS.md` §3, rule 4):

| Schema | Owner role | Used by                                | Migrations        |
| ------ | ---------- | -------------------------------------- | ----------------- |
| `app`  | `app_user` | NestJS (`apps/api`)                    | `apps/api/prisma` |
| `bff`  | `bff_user` | Next.js BFF session store (`apps/web`) | `apps/web/prisma` |

- Each role can only use its own schema; neither can access the other's schema or `public`.
- Roles and schemas are created by `infra/docker/initdb/01-schemas-and-roles.sh` on the **first**
  start of an empty volume. After changing passwords in `.env`, recreate the volume with `pnpm db:reset`.
- `app_user` has `CREATEDB` for Prisma's shadow database (development only).
- **Windows.** `.gitattributes` checks every text file out with LF: with CRLF the container cannot
  run the init script (`/bin/sh^M: bad interpreter`), the roles are not created and Prisma fails
  with `P1000`. A clone made before that rule keeps its CRLF files. On a clean tree run
  `git rm -rq --cached . && git reset --hard` (or clone again), then `pnpm db:reset` and apply the
  migrations again.
- Models and migrations are added per approved story; a migration needs its own review before it
  reaches production (`AGENTS.md` §7).

## Scripts (repo root)

The same commands agents use (`AGENTS.md` §6).

| Command                                           | What it does                                                   |
| ------------------------------------------------- | -------------------------------------------------------------- |
| `pnpm dev`                                        | Run web and api in watch mode (Turborepo)                      |
| `pnpm build`                                      | Build all packages and apps                                    |
| `pnpm typecheck`                                  | Type-check everything (web runs `next typegen` first)          |
| `pnpm lint`                                       | ESLint (web) and oxlint (api)                                  |
| `pnpm test`                                       | Unit tests in both apps (Vitest; no database)                  |
| `pnpm test:scripts`                               | Tests of the harness scripts (`scripts/*.test.mjs`)            |
| `pnpm --filter @archipelago/api test:int`         | API integration tests (needs `pnpm db:up`)                     |
| `pnpm --filter @archipelago/web test:int`         | Web integration tests (needs `pnpm db:up` and `apps/web/.env`) |
| `pnpm --filter @archipelago/api test:e2e`         | API end-to-end tests (needs `pnpm db:up`)                      |
| `pnpm --filter @archipelago/web test:browser`     | Playwright browser checks (local stack running; see below)     |
| `pnpm --filter @archipelago/api openapi:generate` | Regenerate `openapi.json` and `packages/api-client`            |
| `pnpm format` / `pnpm format:check`               | Prettier: fix / check (CI runs the check)                      |
| `pnpm db:up` / `pnpm db:down`                     | Start / stop PostgreSQL and Mailpit                            |
| `pnpm db:logs`                                    | Follow container logs                                          |
| `pnpm db:psql`                                    | Open `psql` as the superuser                                   |
| `pnpm db:wipe`                                    | **Destroys the database volume** and leaves the services down  |
| `pnpm db:reset`                                   | **Destroys the database volume** and starts fresh              |

Run a script in one workspace with `pnpm --filter @archipelago/api <script>` (or `@archipelago/web`).

### Browser checks

Real-browser checks (Playwright: Chromium, Firefox, WebKit) run only locally, never in CI.

1. Once per machine: `pnpm --filter @archipelago/web exec playwright install chromium firefox webkit`
   (browsers go to Playwright's user cache, not the repository).
2. Start the services: `pnpm db:up`, then `pnpm dev`; `apps/web/.env` must set `APP_ORIGIN`.
3. Run `pnpm --filter @archipelago/web test:browser`.

Each run registers new test users in the local database; they stay until `pnpm db:reset`.

CI runs format check, lint, typecheck, unit tests, the harness script tests and build on every pull
request and on pushes to `dev` and `main`. Integration and e2e tests run locally for now; EPIC-10
moves them into CI.

## How work is delivered

Feature work goes through the delivery harness (`AGENTS.md` §8, [`docs/workflow/stages.md`](docs/workflow/stages.md)):

1. `/so:epic EPIC-<nn>` cuts one epic into small single-layer stories (`api`, `web` or `ops`); a
   human approves the backlog.
2. `/so:start <StoryId>`, then `/so:run`: context packet → clarification → specification → review
   → plan → failing tests → implementation → review. The run stops wherever a human decision is
   needed.
3. `/so:approve` or `/so:reject` at each gate. An accepted story is one commit on the epic branch
   `epic/<nn>-<slug>`; an accepted epic is merged into `dev`.

Branches: `main` (released), `dev` (integration), `epic/*` (one epic in delivery). The skills are in
`.claude/skills/`, the commands in `.claude/commands/so/`.

## Security notes

- `.env` files are git-ignored; commit only `.env.example` with placeholders.
- The browser never receives access/refresh tokens; it only gets an opaque HttpOnly session cookie
  from the Next.js BFF. NestJS is the sole authority for authentication, authorization and business rules.
- See `AGENTS.md` §7 and §9 for the full rules and prohibited actions.

## Agent skills

- `.claude/skills/` — the delivery-harness skills (orchestrator, backlog, context builder,
  clarifier, spec, plan, tests, the `api` / `web` / `ops` implementors, reviewers);
  `.claude/agents/stage-runner.md` runs one stage in a clean context; `.claude/settings.json`
  denies destructive Git commands and asks before every push.
- `apps/api/.claude/skills` — two vendor reference skills (`prisma-cli`, `prisma-client-api`),
  tracked in `apps/api/skills-lock.json`.
