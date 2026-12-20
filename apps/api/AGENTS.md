# AGENTS.md — `apps/api` (NestJS modular monolith)

Rules for work inside `apps/api`. The root [`AGENTS.md`](../../AGENTS.md) applies as well and wins on conflict.

**Patterns:** [`docs/api-patterns.md`](docs/api-patterns.md) is the index of the binding api patterns — one line per topic and when to read it; the rules are in [`docs/patterns/`](docs/patterns/): Unit of Work and transactions, configuration and startup, test levels and files, outbox and email, persistence naming and logging, the HTTP pipeline and error format, authentication of protected routes, attempt throttling, lists and pagination. The index also lists the project-wide conventions (§4). Read the index and the topics your task touches.

## Structure

Target guideline: create a directory only when a use case needs it. Which modules and workflows
exist or are planned, what each owns and how they depend on each other is in the
[module map](../../docs/architecture/module-map.md); a new module or a change of ownership needs
an ADR (root §3.12).

```text
apps/api/
├── src/
│   ├── main.ts
│   ├── app.module.ts           # Composition root
│   ├── modules/
│   │   └── <module>/           # One business capability
│   │       ├── contracts/      # Published application interfaces / DTOs
│   │       ├── application/    # Use cases, ports, orchestration within module
│   │       ├── domain/         # Entities, value objects, invariants
│   │       ├── infrastructure/ # Prisma adapters, external implementations
│   │       └── presentation/   # REST controllers, request/response DTOs
│   ├── workflows/
│   │   └── <workflow>/         # One cross-module use case in one Unit of Work
│   ├── infrastructure/
│   │   ├── database/           # Prisma + Unit of Work implementation
│   │   ├── outbox/             # Persistence / processing adapters
│   │   ├── email/              # SMTP adapter of the EmailSender port (Mailpit locally)
│   │   └── logging/            # JsonLogger (ADR-007)
│   └── common/                 # Technical cross-cutting concerns only
├── prisma/                    # app schema/migrations only
└── ...                        # NestJS, testing, and toolchain configurations
```

## Backend rules

- Each module owns its business rules and persistence adapters. Do not import another module's `infrastructure/`, repositories, Prisma models, or domain entities.
- `contracts/` is the minimal published interface for other modules; it contains application interfaces and small DTOs/read models, not NestJS controllers or Prisma-generated types.
- `presentation/` maps HTTP requests and responses, performs validation, and invokes application use cases; it must not contain domain rules or direct Prisma queries.
- `application/` coordinates use cases and invokes domain rules and ports; `domain/` must not depend on NestJS, Prisma, HTTP, or infrastructure.
- `infrastructure/` implements persistence and external ports. Dependencies point toward application/domain abstractions, never the reverse.
- `workflows/` coordinates cross-module scenarios through `contracts/`; atomic operations use one Unit of Work. Modules must not import workflows back into themselves.
- `common/` is not a place for shared business logic or bypassing module boundaries. New shared abstractions require at least two concrete use cases.
- The HTTP API is versioned under `/api/v1`; OpenAPI is the contract source for the generated client. DTO and endpoint changes must maintain contract consistency.
- Every read and write of Workspace data is scoped to the caller's Workspace, resolved on the server from the authenticated principal (BRD NFR-002). A Workspace ID sent by the client is never trusted, and a guessed resource ID grants nothing. How a module resolves the Workspace, the `workspace_id` column and the answer for another Workspace's resource are one project-wide decision ([ADR-011](../../docs/adr/ADR-011-workspace-scoping.md)), not a per-module choice.
- NestJS `prisma/` manages only the `app` schema. The backend must not read or modify `bff` session tables.
- Circular module imports, `forwardRef()` as a workaround for cycles, and direct access to other modules' repositories are prohibited.

## Data access and concurrency

Part of the quality bar (root §5.2); planned, implemented and reviewed alike.

- **Queries.** A use case reads what it needs in a fixed number of queries: none per item of a list, none repeated for a value already read. A read whose result grows with user data is bounded (ADR-013) or selects only the columns it uses. A filter or order on a large table has an index, or the plan says why none is needed.
- **Transactions.** A transaction holds the reads and writes that must be atomic, and nothing that can run before or after it; a row lock is taken as late and held as briefly as the invariant allows. Reads that must agree with each other are made in one transaction, not across two.
- **Every write answers:** two requests run it at once; a retry repeats it (ADR-016); the row changed since it was read (ADR-012); the ID belongs to another Workspace (ADR-011); the state is one the UI never sends; it fails halfway. The answer is in the code — a constraint, a lock, a version check, one transaction — or the plan states why the case cannot occur.
- **An invariant has one home in `domain/`.** A DTO check in front of it is a second line of defence, not its replacement: a use case called from a workflow or another module meets no DTO.

## Framework notes

- **NestJS version.** This app's NestJS is likely newer than what you know. Check the documentation before using an API from memory: <https://docs.nestjs.com/llms.txt> indexes it, with a markdown page per chapter.
- **ESM.** The project and Nest's packages are ESM: relative imports end in `.js`, `__dirname` does not exist (use `import.meta.dirname`). Tests run on Vitest, so mocks are `vi.fn()`, not `jest.fn()`.
- **Decided, do not replace:** persistence is Prisma (root §2); request DTO validation is `class-validator` through `ValidationPipe` (root §5) — Standard Schema pipes (Zod, Valibot) are not used without an ADR.
- **First-party packages.** Before adding a third-party library or writing your own, check whether a `@nestjs/*` package covers the need (the documentation index lists them). Adopting one is still a dependency decision: it is recorded in the story plan, or in an ADR when it adds an infrastructure component (root §3.1, §5).
- **NestJS Observe** (hosted telemetry and its MCP server) is not adopted. Do not run `npx @nestjs/observe link` or add `ObserveModule` without an approved ADR (root §3.1, §9).
