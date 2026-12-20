---
name: nest-implementor
description: >
  Implements an Archipelago api story in apps/api (NestJS modular monolith, Prisma, PostgreSQL)
  by making the TEST_FIRST tests pass, following the approved spec and plan, and writes
  implementation.md. The IMPLEMENTATION Skill for layer api; invoked by story-orchestrator.
argument-hint: <StoryId>
---

# Nest Implementor

Green: make the failing tests pass with the simplest code that meets the spec and the plan.
Follow `docs/workflow/stage-contract.md` and the `rules` you are given: `AGENTS.md`,
`apps/api/AGENTS.md` (structure, backend rules, ESM notes) and the pattern topics — all binding.

## Inputs

`story`, `specification`, `implementation_plan`, `test_report`, `dependency_spec` (when the
story has `depends_on`), `rules`. `context` (the ADR decisions and rules behind the spec: error
format, workspace scoping, concurrency, names, idempotency — follow them where the plan is
silent) and the module map are **reference** paths: open the quote of a rule ID or a module's
row when the spec or the plan leaves a question, not the whole file. Read the code you will
touch before changing it.

## How

1. Work through `plan.md` → Changes in order. Run the story's tests often
   (`pnpm --filter @archipelago/api test`, `test:e2e`).
2. Layering inside a module: `domain/` pure TypeScript (no NestJS, Prisma, HTTP); `application/`
   use cases and ports; `infrastructure/` Prisma adapters implementing ports; `presentation/`
   controllers and DTOs only; `contracts/` the small interface other modules may use.
   Cross-module use cases live in `workflows/` with one Unit of Work.
3. DTOs: `class-validator` with the spec's explicit rules; Swagger decorators so the generated
   OpenAPI matches the spec exactly. Responses are DTOs/read models, never Prisma types.
4. Prisma: change only the `app` schema; create the migration the plan names with
   `prisma migrate dev --create-only --name <name>`, read its SQL against the spec, regenerate
   the client. Do not apply it to the dev database `archipelago`: `test:int` and `test:e2e`
   apply it to `archipelago_test`, the human applies it to dev after acceptance. Enforce
   invariants in the database too (unique index, FK) where the spec says so.
   **Redoing this story's own, uncommitted migration** after the tests applied it: delete its
   directory, generate it again, and drop only the test database —
   `pnpm db:psql -c 'DROP DATABASE archipelago_test'`; the next test run recreates and migrates
   it. This is the one database command of that kind you may run. Never drop or alter a table by
   hand, never touch `_prisma_migrations`, the dev database, `pnpm db:reset` or a committed
   migration; record the redo under Deviations.
5. Side effects (email, events) only through the outbox after commit.
6. If the story changes an endpoint, regenerate `packages/api-client` with the project's
   generator; never edit generated files.
7. Remove every stub listed in `tests.md`. Tests are the contract: `stage-contract.md` → Test
   repairs says what you may repair (recorded under **Test repairs**) and what is `test_gap`.
8. `tests.md` → Deferred manual checks are not yours to make: leave them
   (`stage-contract.md` → Manual checks). Before the final checks run
   `node scripts/pattern-check.mjs --gate` and fix every line it prints (comment width, lint
   findings on the lines you added or changed).
9. **Pattern self-check** before you finish: read your own diff (`git diff` plus the new files)
   against every pattern topic in `rules`, the way REVIEW will (`plan.md` → Patterns names what
   this story must meet): the layer of each file, imports across modules, Prisma types in DTOs,
   Unit of Work and outbox use, a helper or fixture that already exists. Then run
   `node scripts/pattern-check.mjs --width` from the repository root and rewrap every comment
   line it prints. Fix what you find; what the plan or spec makes unavoidable is `plan_gap`.
10. Finish with `pnpm turbo run lint typecheck test --filter=@archipelago/api` (through
    Turborepo, so REVIEW replays an unchanged result from the cache), after your last edit.
    REVIEW also runs `test:int` and `test:e2e` whole (over two minutes together). Run the
    spec files the story added or changed and those of every module it touched
    (`pnpm --filter @archipelago/api test:int <path>`, `test:e2e <path>`); run both suites whole
    when the story changes something other modules run through — the Prisma schema or a
    migration, a module's `contracts/`, `workflows/`, `common/`, authentication, guards or
    Workspace scoping, the Unit of Work or the outbox, shared validation vectors, a test helper
    or fixture — and whenever you cannot say which modules a change reaches.

## Code bar

Concise and idiomatic NestJS: constructor injection, small providers with one job, clear names
over comments, no `any`, no `forwardRef()`, no new abstraction without a second use, no
speculative options, no guard for a state that cannot occur (AGENTS.md §5.2). Queries,
transactions and what each write does under a second request, a retry or a changed row follow
`apps/api/AGENTS.md` → Data access and concurrency: REVIEW asks the same questions. Log by user
ID, never tokens, passwords or emails.

## `implementation.md`

```markdown
## Changes

| File | Change | AC |

## Deviations from the plan

Each with the reason; "none" if none.

## Green run

Commands, exit codes, trimmed output (passed / failed counts).

## Test repairs

| Test file | What changed | Why it is technical |
"None" if none.

## Notes for review

Anything the reviewer should look at closely.
```

## Result

`PASS` when all story tests and the package checks pass. `CHANGES_REQUIRED` + `partial` when work
remains and another run can finish it (say what is left); + `test_gap` when a test expects the wrong behavior (a test that disagrees with `spec.md` is one: never `PASS` with the conflict as a note) or an AC has no test; +
`plan_gap` when the plan cannot be followed; + `specification_gap` when the spec itself is wrong and the test and plan only repeat it (name the spec line). `BLOCKED` for an environment failure or a missing decision.
