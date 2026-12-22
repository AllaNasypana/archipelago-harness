# AGENTS.md — Archipelago

> Project-wide rules for every task in this repository. App-specific rules: [`apps/web/AGENTS.md`](apps/web/AGENTS.md), [`apps/api/AGENTS.md`](apps/api/AGENTS.md); CI, infrastructure and runbooks: [`infra/AGENTS.md`](infra/AGENTS.md). Product rules: §5.1. Architectural implementation choices still require ADR approval.

## 1. Product Context

Archipelago is a personal-first application for aligning invested time with strategic priorities through the loop **Choose Focus → Invest Time → Reflect → Adjust**. Each user works in a personal Workspace. It is not a task manager or productivity-scoring system. What the product does — scope, entities, rules, flows — is defined only in the product documents (§5.1), not in this file. The initial release targets approximately 20–100 users. **English (en) is the default UI language; Ukrainian (uk) is mandatory by the first MVP release.** Every UI string is externalized with `en` and `uk` keys from the start; user-authored content is never auto-translated.

## 2. Technology Stack

- Monorepo: pnpm workspaces, Turborepo, TypeScript.
- Web: Next.js App Router, React, Tailwind CSS, shadcn/ui, TanStack Query, Zustand only where appropriate for UI/client state, React Hook Form + Zod.
- API: NestJS modular monolith, REST `/api/v1`, OpenAPI, Prisma, PostgreSQL; `class-validator` for request DTO validation.
- Planned real-time communication: Socket.IO with NestJS WebSocket gateways, introduced only when a core or later epic requires real-time features.
- Runtime/infrastructure (MVP): Docker Compose locally (PostgreSQL + Mailpit); production on a single VPS with Docker Compose + Caddy; email through an SMTP provider behind an email port; GitHub Actions for CI. AWS (EC2/ECR/S3/SES/CloudWatch/SSM), Terraform and GitHub Actions OIDC are deferred to a future ADR.
- Determine tool versions from pinned repository files; do not guess versions.

## 3. Architecture Rules

1. Follow the modular monolith and DDD-lite approach; do not introduce microservices or new infrastructure components without an approved ADR.
2. `apps/web` owns the Next.js UI and thin BFF; `apps/api` is the sole authority for authentication, authorization, and business rules.
3. The browser receives only a random opaque session identifier in a secure HttpOnly cookie. Access JWTs and opaque refresh tokens remain server-side in the BFF session store. Never expose them to Client Components, localStorage, or browser-visible responses.
4. PostgreSQL has logically separate schemas, `app` (NestJS) and `bff` (Next.js), with separate database credentials and migration ownership. Neither application may access the other's private tables.
5. The OpenAPI-generated NestJS client is server-only. The browser communicates with the same-origin Next.js BFF, never directly with the private NestJS API.
6. Backend modules expose minimal application contracts within `apps/api`. Direct imports of other modules' repositories, infrastructure, or domain entities are prohibited. Exchange IDs, commands, and DTOs/read models, not Prisma-generated models.
7. Inter-module dependencies must be unidirectional; application workflows coordinate cross-module use cases. Do not use `forwardRef()` to conceal architectural cycles.
8. The domain layer must not depend on NestJS, Prisma, HTTP, or UI. Infrastructure implements ports, not the other way around.
9. A use case that must be atomic across modules runs in one Unit of Work and one PostgreSQL transaction, coordinated from `workflows/` (the [module map](docs/architecture/module-map.md) lists them). Do not replace such an invariant with an asynchronous event handler.
10. External side effects (including email delivery) occur after commit through a transactional outbox with retry and idempotency semantics.
11. Start API contract changes by aligning OpenAPI/DTO definitions; do not create parallel, incompatible contracts in web and api.
12. Document proposed changes to security boundaries, module ownership, data ownership, or deployment topology in a proposed ADR and obtain approval before implementing them.
13. Socket.IO is planned, not a baseline dependency; introduce it only through an approved ADR that keeps rules 3 and 5 intact.

## 4. Repository Structure

The structure below is a **target guideline**, not a requirement to create every directory immediately. Create a directory only when a corresponding use case arises. Do not change approved boundaries merely to simplify imports. Internal structure and rules of each app: `apps/web/AGENTS.md`, `apps/api/AGENTS.md`.

```text
archipelago/
├── apps/
│   ├── web/                    # Next.js: UI + thin BFF
│   └── api/                    # NestJS: modular monolith
├── packages/
│   ├── api-client/             # OpenAPI-generated, server-only
│   ├── shared/                 # Minimal framework-independent utilities
│   └── config/                 # Shared TypeScript config
├── scripts/                    # harness.mjs: delivery-harness state machine
├── infra/                      # ops: rules in infra/AGENTS.md
│   ├── docker/
│   └── terraform/              # Deferred: only after an approved infrastructure ADR
├── docs/
│   ├── product/                # BRD, PRD
│   ├── epics/                  # One specification per epic
│   ├── design/                 # Mockups and their corrections
│   ├── adr/                    # Architecture decisions
│   ├── architecture/           # Module map
│   ├── audits/                 # Harness audits
│   ├── workflow/               # Delivery harness definition
│   ├── stories/                # Story artifacts per epic
│   └── runbooks/
└── .github/workflows/
```

### 4.1. Shared Packages and Dependency Rules

- `packages/api-client`: generated HTTP contracts/client and required transport types only; server-only for `apps/web`, with no imports from `apps/api` source files.
- `packages/shared`: minimal framework-independent types and utilities; do not move backend module contracts, Prisma models, auth/session logic, or domain services here.
- `packages/config`: the shared TypeScript configuration; no runtime business dependencies.
- `apps/web` and `apps/api` must not import each other's source files. Their runtime interaction is through HTTP/OpenAPI.
- Use package exports; do not bypass boundaries using TypeScript path aliases or deep imports.
- Individual feature or module structures may be simplified as long as ownership and dependency rules remain intact.

## 5. Coding Conventions

- Enable TypeScript `strict`; do not use `any` to bypass type checking without justification.
- Follow existing formatter, lint rules, naming conventions, and package exports; do not change them without approval.
- Add dependencies only when there is a demonstrated need; use pnpm and the workspace protocol for internal packages.
- Keep changes minimal and localized; do not refactor unrelated modules unless requested.
- Validate untrusted input at server boundaries; frontend validation does not replace backend validation.
- NestJS DTOs use `class-validator` for transport validation with explicitly configured options; library defaults are not an approved business policy.
- `apps/web` mirrors server validation with React Hook Form + Zod for immediate feedback only; NestJS stays authoritative. Do not import NestJS DTO source into `apps/web`; a rule implemented on both sides has shared test vectors (§6).
- Do not edit generated code by hand (`packages/api-client`, Prisma client); change the source (OpenAPI, `schema.prisma`) and regenerate.
- Project-wide conventions are decided once, not per story. Decided: ID strategy (ADR-005), date/time handling (ADR-006), logging format (ADR-007), API error format (ADR-008), workspace scoping (ADR-011), optimistic concurrency (ADR-012), pagination (ADR-013), the `weeks` module (ADR-014), unique-name comparison (ADR-015), repeated mutations (ADR-016), the date library (ADR-017), ordering by name (ADR-018), where a list is read (ADR-019), locale-aware date, number and plural formatting in `apps/web` (ADR-020). None is open (api: `apps/api/docs/api-patterns.md` §4; ADR-019 and ADR-020 are web conventions, cited from `apps/web/docs/patterns/`); for a new one, propose options and ask (§8.2).
- Keep public comments and documentation aligned with behavior; do not restate obvious code.
- Write concise, idiomatic code that a person reads easily: clear names over comments, small functions/components with one job, no speculative abstractions, options or layers the story does not need.

## 5.1. Product Rules — Where They Live

- Business rules, flows and acceptance criteria live in the product documents, not here: `docs/product/archipelago-business-requirements.md` (BRD), `docs/product/Archipelago_PRD_v1.2.md`, `docs/epics/EPIC-*.md`. Precedence on conflict: BRD → epic → PRD.
- Read the BRD rules and the epic referenced by a story before designing or implementing it; quote rule IDs (BR-, FR-, epic AC IDs) in artifacts.
- UI follows `docs/design/README.md`; mockups are visual references and the listed corrections win over them. Do not infer new features, limits or fields from mockups, placeholder directories or infrastructure.
- A product decision that is missing or conflicting is raised to the owner, never decided in code.

## 5.2. Quality Bar — One for Planning, Implementation and Review

The stage that plans, the one that writes and the one that reviews weigh the same things, in proportion to the story's risk; "nothing to note" is a valid answer. Layer specifics: `apps/api/AGENTS.md` → Data access and concurrency, `apps/web/AGENTS.md` → Rendering and data flow.

- **Simplicity.** The simplest code that meets the acceptance criteria. No branch, guard, option, parameter or layer for a state that cannot occur or a need the story does not have, and no second copy of a use case, helper or type that exists. There is no limit on lines, function length or the number of effects, props or parameters: judge whether a person follows the code, not its size. Never removed as needless: validation at a server boundary, an authorization or Workspace check, a domain invariant, a concurrency protection (lock, version check, unique constraint), a second line of defence an ADR or a pattern asks for.
- **Performance.** Look at what grows with user data on a path a user waits for: the number of queries or requests, the size of a read, the time a lock is held, repeated rendering work. Fix what is wrong by construction; do not optimise on a guess, and do not require a benchmark.
- **Tests.** Minimum sufficient behavioural coverage: each case is verified once, at the lowest level that can observe it; a second level only for a different guarantee (the rule in a unit test, its wiring or authorization over HTTP). An assertion must fail when the behaviour breaks: call order, constructor arity, class names or copied text are asserted only where they are the contract. Boundary and negative cases, the red run before the code and the trace from every acceptance criterion to a test stay.
- **Severity by impact.** Blocking: a failing check, a breach of a binding rule (an `AGENTS.md`, an Accepted ADR, a pattern topic), wrong behaviour, an unmet acceptance criterion, a security, authorization or data-integrity defect, a race that loses or duplicates data, a broken architecture boundary, work that grows without bound with user data on a user path, a test that passes whether or not its behaviour holds. Non-blocking: a naming or structure preference, an optional refactoring, an alternative design, a cheaper query with no stated need, a risk that depends on data the product does not have yet.

## 6. Testing Strategy

Commands (repository root; Turborepo runs them per package, `--filter <package>` narrows):

| Purpose                                                             | Command                                                  |
| ------------------------------------------------------------------- | -------------------------------------------------------- |
| Lint / typecheck / unit tests / build                               | `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build` |
| Tests of the harness scripts (`scripts/*.test.mjs`; CI runs it)     | `pnpm test:scripts`                                      |
| Formatting of code and configs (CI runs it; `pnpm format` fixes)    | `pnpm format:check`                                      |
| Local PostgreSQL + Mailpit                                          | `pnpm db:up` (`db:down`, `db:reset`)                     |
| API integration tests (`*.int-spec.ts`, needs DB)                   | `pnpm --filter @archipelago/api test:int`                |
| Web integration tests (`*.int-spec.ts`, needs DB + `apps/web/.env`) | `pnpm --filter @archipelago/web test:int`                |
| Web browser checks (`e2e/*.browser-spec.ts`, needs DB + `pnpm dev` + `playwright install`) | `pnpm --filter @archipelago/web test:browser` |
| API e2e tests                                                       | `pnpm --filter @archipelago/api test:e2e`                |
| Prisma client                                                       | `pnpm --filter @archipelago/api prisma:generate`         |
| Web Prisma client (before web typecheck, test, build)               | `pnpm --filter @archipelago/web prisma:generate`         |

- Business-rule changes require unit tests; Prisma transactions, authorization, session lifecycle, and outbox behavior require integration tests.
- `apps/web` uses Vitest + Testing Library (ADR-001): test pure functions, Zod schemas, custom hooks (`renderHook`), components with behavior, and BFF route handlers. Real-browser checks (Playwright, local only) follow ADR-021.
- For REST contract changes, verify consistency between OpenAPI and the generated client.
- A validation rule implemented in both Zod and `class-validator` is tested with the same accept/reject vectors on both sides, including boundaries and Unicode. The vectors live in `@archipelago/shared/validation-vectors`; the api story writes them, the web story imports them ([ADR-004](docs/adr/ADR-004-shared-validation-vectors.md)).
- For module-boundary changes, run architecture/dependency checks; circular dependencies are not permitted.
- CI (`.github/workflows/ci.yml`) runs `format:check`, lint, typecheck, unit tests, the harness script tests (`pnpm test:scripts`) and build on every pull request and on pushes to `dev` and `main`; integration and e2e tests run locally (they need PostgreSQL).
- Never claim checks passed unless you ran them. Report the exact commands, results, and environment limitations.
- Do not modify or delete tests merely to conceal a defect.

## 7. Security Rules

- Do not commit secrets, credentials, tokens, private keys, or production `.env` files; use placeholders in examples.
- Only NestJS handles passwords and stores only adaptive password hashes (algorithm and parameters per the approved ADR).
- Never log or send to analytics: passwords, access/refresh tokens, session identifiers, verification/reset tokens, OAuth codes or ID tokens, Reflection text. Identify users in logs by ID, not by email or name.
- NestJS enforces authorization for every protected resource; UI visibility is not authorization.
- Cookie-based BFF routes must account for CSRF, XSS, session fixation, expiration, and logout/revocation.
- Do not bypass database grants or server-only boundaries to speed up implementation.
- Do not change IAM, secrets, production deployment, or database migrations without a separate task-appropriate review.

## 8. Agent Workflow & Definition of Done

**Delivery harness.** Feature work goes through the workflow in `docs/workflow/`: `stage-map.yaml` (stages, inputs, routing, gates, size limits, write paths — normative), `artifact-paths.yaml` (where artifacts live, who writes them), `stage-contract.md` (what every stage does the same way), `artifact-lifecycle.md`, `artifact-schema.md`, `state-schema.md`; `stages.md` explains them to people. One epic at a time is cut into small single-layer (`api`, `web` or `ops`) stories under `docs/stories/epic-<nn>/`; one story at a time goes from its context packet and an interactive clarification to human acceptance. The product documents are read whole only when an epic is sliced and when a story's `context.md` is built; every other stage reads that packet, which quotes the rules that bind the story. Skills live in `.claude/skills/`, the stage subagent in `.claude/agents/stage-runner.md`, commands in `.claude/commands/so/` (`/so:epic`, `/so:start`, `/so:run`, `/so:next`, `/so:status`, `/so:approve`, `/so:reject`). `/so:run` drives the story stage by stage, each in a fresh subagent, and stops only where a human is needed; `/so:next` does one stage. Workflow state and history are written only by `scripts/harness.mjs`, which `story-orchestrator` calls; never edit them by hand. Only `story-orchestrator` touches Git: each epic runs on a local branch `epic/<nn>-<slug>` from `dev`, each accepted story is one commit there (`feat(<layer>): <title> (<StoryId>)`), and the accepted epic is merged `--no-ff` into `dev` and pushed (`docs/workflow/stage-map.yaml` → `git`). A review `PASS` is never human approval.

**Promoting agreements.** A convention a story settles that later stories must follow (a pattern, a test level, a config rule) moves into a topic under `apps/<layer>/docs/patterns/` with its line in the index `apps/<layer>/docs/<layer>-patterns.md` (`infra/AGENTS.md` for ops), this file or an ADR at that story's `HUMAN_ACCEPTANCE`; story artifacts are working files, not the place future work looks for rules. Promote only what a story of another feature or module must follow: how one feature works belongs to its code and the module map.

**Fixes after acceptance.** A commit that fixes a defect in a story already accepted — not a new requirement, a product change, a refactoring or maintenance — carries the trailers `Story: <StoryId>` (one line per story it repairs) and `Defect: escaped`. Add `Missed-by: <STAGE>` (several, comma-separated) only where the evidence names the stage; without it the fix counts as `unknown`. `node scripts/harness-report.mjs --totals` lists these commits, a proxy for escaped defects; nothing checks them and nothing blocks on them.

1. Before making changes, read relevant `AGENTS.md` files, ADRs, task acceptance criteria, and existing implementations.
2. If a decision is unapproved or requirements conflict, present options and request approval; do not invent architectural decisions.
3. Before implementation, briefly identify scope, dependencies, risks, and checks; propose a plan for substantial changes.
4. Modify only files within task scope; do not create application code when only design or documentation was requested.
5. Before reporting done, run `pnpm lint`, `pnpm typecheck` and `pnpm test` for every changed package (and `pnpm build` before a PR); a check that cannot run is reported as not run, with the reason.
6. Summarize changed areas, check results, unresolved questions, and risks.
7. A task is complete only when every acceptance criterion is covered by a test or an explicit, stated reason, and outstanding unverified items are listed.

## 9. Prohibited Actions

- Do not violate approved ADRs without a newly approved decision.
- Do not import Prisma repositories or private files from other business modules.
- Do not use direct browser-to-NestJS authentication flows that violate the BFF boundary.
- Do not run destructive migrations, production deployments, data deletion, or IAM changes without explicit authorization.
- Do not introduce Redis, Kafka, Kubernetes, microservices, or other major components without architectural approval.

## 10. Reference Documents

- Product: BRD, PRD v1.2, `docs/epics/` (§5.1); design: `docs/design/README.md`.
- Established patterns: the indexes `apps/api/docs/api-patterns.md` and `apps/web/docs/web-patterns.md`, each with its topics under `docs/patterns/`; read the index and the topics the task touches.
- Architecture decisions: `docs/adr/` (only `Accepted` ADRs are binding; `Proposed` ones need approval before implementation); modules, workflows and web features: `docs/architecture/module-map.md`.
- Setup, commands and local services for people: `README.md`.
- Delivery workflow: `docs/workflow/`; stories: `docs/stories/`; operations: `docs/runbooks/`.
- If a referenced document does not exist, report its absence instead of assuming its content.
