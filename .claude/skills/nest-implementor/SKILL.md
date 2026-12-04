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

`story`, `context` (the ADR decisions and rules behind the spec: error format, workspace scoping,
concurrency, names, idempotency — follow them where the plan is silent), `specification`,
`implementation_plan`, `test_report`, `dependency_spec` (when the story has `depends_on`),
`rules`. Read the code you will touch before changing it.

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
7. Remove every stub listed in `tests.md`. **Tests are the contract, with one allowance.** You
   may repair a _technical_ defect in a test file — an import path, a missing `await`, setup or
   teardown, a mock's shape, a selector or accessible name that the spec does not fix, a typo —
   when the test cannot run or cannot reach its assertion as written. Record every repair under
   **Test repairs** (file, what changed, why it is technical). You may never change what a test
   expects: a status code, an error code, a value, a text the spec states, the number of calls,
   or which cases run; never delete, skip or loosen a test. The same holds for an existing test
   that is not in `tests.md`: if the story makes its expectation wrong, that is `test_gap`. If the expectation itself is wrong,
   or an AC has no test, stop and return `CHANGES_REQUIRED` + `test_gap` naming each test and
   why. REVIEW reads the diff of every repaired file; an unrecorded or non-technical change is
   blocking.
8. A manual check in `tests.md` (`stage-contract.md` → Manual checks): perform it only if your
   tools can, and record the result with its evidence; otherwise leave it `not met`.
9. **Pattern self-check** before you finish: read your own diff (`git diff` plus the new files)
   against every pattern topic in `rules`, the way REVIEW will (`plan.md` → Patterns names what
   this story must meet): the layer of each file, imports across modules, Prisma types in DTOs,
   Unit of Work and outbox use, a helper or fixture that already exists. Fix what you find; what
   the plan or spec makes unavoidable is `plan_gap`.
10. Finish with `pnpm --filter @archipelago/api lint typecheck test` and `test:e2e` when relevant.
    Format only the files you changed (`pnpm exec prettier --write <files>`).

## Code bar

Concise and idiomatic NestJS: constructor injection, small providers with one job, clear names
over comments, no `any`, no `forwardRef()`, no new abstraction without a second use, no
speculative options. Log by user ID, never tokens, passwords or emails.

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
remains and another run can finish it (say what is left); + `test_gap` when a test expects the wrong behavior or an AC has no test; +
`plan_gap` when the plan cannot be followed. `BLOCKED` for an environment failure or a missing decision.
