# API patterns — `apps/api`

How recurring problems are solved in `apps/api`. This file is the **index**: one row per topic,
the rule in one line, and when a story needs the whole topic. The rules themselves are in
[`patterns/`](patterns/). Read together with [`AGENTS.md`](../AGENTS.md); root
[`AGENTS.md`](../../../AGENTS.md) wins on conflict.

`CONTEXT` lists, in the story's `context.md`, the topics the story needs; every later stage reads
those in full. Section numbers (§1, §7) are stable: code comments, ADRs and reviews cite them.

| §   | Topic                                                                | In one line                                                                                                                                                                  | Read it when the story…                                              |
| --- | -------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| 1   | [Unit of Work and transactions](patterns/01-unit-of-work.md)         | `UnitOfWork.run(work)` is one PostgreSQL transaction; errors are rethrown unchanged                                                                                          | writes to the database                                               |
| 2   | [Configuration and startup](patterns/02-configuration.md)            | Configuration is validated at startup and the app fails fast                                                                                                                 | adds or reads an environment variable                                |
| 3   | [Test levels and files](patterns/03-tests.md)                        | `pnpm test` is database-free; PostgreSQL means `*.int-spec.ts` or `test/*.e2e-spec.ts`                                                                                       | **every api story**                                                  |
| 4   | Project-wide conventions (below)                                     | The accepted ADRs and their rule in one line                                                                                                                                 | **every api story** (it is in this file)                             |
| 5   | [Outbox and email](patterns/05-outbox-email.md)                      | Side effects go through the outbox after commit; ports in `src/common/`, adapters in `infrastructure/`                                                                       | sends an email or has any side effect after commit                   |
| 6   | [Persistence naming and logging](patterns/06-persistence-logging.md) | snake_case through `@@map` / `@map`; logs are a constant message plus allowlisted fields; a new Workspace table gets the deferred revision trigger                           | adds a Prisma model or a log call                                    |
| 7   | [HTTP pipeline and errors](patterns/07-http-errors.md)               | `configureApp` sets the prefix, the validation pipe and the error filter; errors follow ADR-008                                                                              | adds or changes an endpoint                                          |
| 8   | [Authentication of protected routes](patterns/08-authentication.md)  | `SessionGuard` + `@CurrentPrincipal()` from the `identity` contracts; Workspace via `CallerWorkspace`, resource by ID via `assertWorkspaceResource`                          | adds a protected endpoint or reads/writes a Workspace resource by ID |
| 9   | [Attempt throttling](patterns/09-attempt-throttling.md)              | A `ThrottlePolicy` per protected action; counters in the database                                                                                                            | limits attempts on an endpoint                                       |
| 10  | [Lists and pagination](patterns/10-lists.md)                         | `{ items, nextCursor }` via `pageOf`, cursor codec in `src/common/`, keyset on `limit + 1`, `uk-x-icu` names; an aggregate keyed by a parent is `{ items }` without a cursor | adds a list endpoint                                                 |

## §4 Project-wide conventions

Decided: ID strategy ([ADR-005](../../../docs/adr/ADR-005-id-strategy.md)), date/time handling
([ADR-006](../../../docs/adr/ADR-006-date-time-handling.md)), logging format
([ADR-007](../../../docs/adr/ADR-007-logging-format.md)), API error format
([ADR-008](../../../docs/adr/ADR-008-api-error-format.md), §7), Workspace scoping
([ADR-011](../../../docs/adr/ADR-011-workspace-scoping.md), §8), unique-name comparison
([ADR-015](../../../docs/adr/ADR-015-unique-name-comparison.md), §6), pagination
([ADR-013](../../../docs/adr/ADR-013-pagination.md), §10), name ordering
([ADR-018](../../../docs/adr/ADR-018-name-ordering.md), §10), optimistic concurrency
([ADR-012](../../../docs/adr/ADR-012-optimistic-concurrency.md), §1), date library
([ADR-017](../../../docs/adr/ADR-017-date-library.md), §6: `temporal-polyfill`, imported only by
the domain of `weeks`; no `Temporal` type crosses a contract), repeated mutations
([ADR-016](../../../docs/adr/ADR-016-idempotent-mutations.md), §1).

Accepted and implemented in part: the table says what is delivered and what is still to come.
When a story delivers the rest of an ADR, its rule gets a topic file (or a section of one), a row
above, and the ADR moves to the list of decided conventions.

| Convention | ADR                                                  | Decision in one line                                                                                 | Delivered / still to come                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| ---------- | ---------------------------------------------------- | ---------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Week       | [ADR-014](../../../docs/adr/ADR-014-weeks-module.md) | `weeks` module: per-week timezone fixed at week start, finalized state, lock taken by every mutation | timezone history and "today": done (US-03-11-api); week rows, finalized state, `weekOf`, `assertOpen` lock: done (US-04-01-api, §1); week of an instant (`weeksOfInstants`, D-05-07): done (US-05-01-api); week position, `weekAfter` and `isMonday` (US-06-01-api); `weekEndOf` (Sunday of a Monday) and `FIRST_WEEK_START` beside `LAST_WEEK_START` (US-06-18-api); `relativeWeek` (week by offset from the current one, with the first week of use) (US-07-01-api); `pastWeeks` (a page of past weeks down to the first week of use) and `WeekStatus.finalizedAtOf` (times of finalization) (US-08-01-api); `pastWeek` (one past week with its boundaries as instants) (US-08-03-api); `weekDaysOf` (the seven dates of a Monday's week) (US-08-04-api); mark finalized (`WeekFinalization`, only for the workflow `week-finalization`): done (US-08-08-api) |

No project-wide convention is open at the moment (root `AGENTS.md` §5). A new one (AGENTS.md §5) is decided once — by an
ADR, or by a decision promoted to this file — never per story; the first story that needs it is
`BLOCKED` until it is settled.

## Adding to the patterns

A rule is added at a story's acceptance (`review.md` → Promote) and only when a story of
**another module** must follow it. How one module works belongs to its code and to the
[module map](../../../docs/architecture/module-map.md), not here. Prefer changing an existing
rule over adding one; a new rule gets at most five lines in its topic and, if it is a new topic,
one row above. `EPIC_REVIEW` checks that the files stayed lean.
