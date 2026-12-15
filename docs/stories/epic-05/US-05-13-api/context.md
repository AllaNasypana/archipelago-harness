---
artifact_type: context
story: US-05-13-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-14T14:31:22Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-05/US-05-13-api/story.md, version: 1 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: apps/api/AGENTS.md, commit: 6713c3d23d6b }
  - { path: apps/api/docs/api-patterns.md, commit: af8c74a8eb06 }
  - { path: apps/api/docs/patterns/01-unit-of-work.md, commit: fac46a91d257 }
  - { path: apps/api/docs/patterns/03-tests.md, commit: 39424207d8a8 }
  - { path: apps/api/docs/patterns/06-persistence-logging.md, commit: 39424207d8a8 }
  - { path: apps/api/docs/patterns/07-http-errors.md, commit: 029257e94af5 }
  - { path: apps/api/docs/patterns/08-authentication.md, commit: 5cbca0676551 }
  - { path: docs/architecture/module-map.md, commit: 0f88fa5c3b23 }
---

# US-05-13-api — Context

## Story in one line

`workspaces` gains a revision column on `app.workspaces` that a PostgreSQL trigger on every
`app` table with `workspace_id` changes in the writer's transaction, plus one protected read of
the caller's revision. The web poll of D-05-18 (2) (US-05-16-web) uses it to tell that the data
it shows is old. The migration is hand-written SQL that alters an existing table and adds a
trigger to eight existing tables, so the risk is high.

## Sources

### docs/product/archipelago-business-requirements.md

#### NFR-002

> - **Requirement:** Every read and write is authorized server-side against the user's Workspace; guessing IDs grants nothing; UI visibility is not authorization.

#### NFR-003

> - **Requirement:** Name uniqueness, progress updates, plan versions, reflection drafts and finalization are safe under concurrent requests; stale writes are rejected, never silently overwritten; finalized history cannot be modified by a race.
> - **Requirement (cont., D30):** Repeating an action after an unclear failure never applies it twice: a repeated save creates no duplicate Contribution, and repeating Archive, Restore, Complete, Reopen or Finalize on an item already in that state succeeds without any further effect. The application never repeats a change on its own; the user sees the current state and decides.

### docs/stories/epic-05/decisions.md

#### D-05-20 — Decision

> - **Decision:** The Workspace revision is a column on `app.workspaces`, bumped by a PostgreSQL
>   trigger on every table of schema `app` that has `workspace_id` (ADR-011), in the writer's
>   transaction. An integration test reads the catalog and fails when a table with `workspace_id`
>   has no revision trigger. The revision is read through the `workspaces` module contract. The
>   trigger writes into the `workspaces` module's table from other modules' tables; this decision
>   allows exactly that. The migration touches existing tables: risk high.

#### D-05-20 — Owned by

> - **Owned by US-05-13-api:** the ADR-011 Amendment (or a short ADR) that allows exactly this write,
>   promoted at its HUMAN_ACCEPTANCE (AGENTS.md §8) unless the owner writes it first; this
>   decision is the owner's approval (AGENTS.md §3.12). No stage writes `docs/adr/`.

#### D-05-20 — Hands off to

> - **Hands off to:** EPIC-09 (account deletion deletes by `workspace_id` past the revision
>   triggers, with D-05-10)

#### D-05-18 — item (2)

> (2) while the tab is visible, when the Workspace revision changed — a
>   cheap poll of the revision about every 5 seconds through a BFF `GET` (interval: D-05-24).

#### D-05-21 — item 1

> 1. The re-read (feedback story 3) is two web stories: the return to the tab with the hold rule
>      (US-05-15-web) and the revision poll (US-05-16-web, after the api endpoint).

#### D-05-09

> - **Decision:** Besides the port without an update or delete method (US-05-02-api), the database
>   refuses every `UPDATE` and `DELETE` of a row of `app.goal_progress_events` with an error: a
>   `BEFORE UPDATE OR DELETE` trigger added by US-05-08-api. Test cleanup gets past it only in test
>   support, never in `apps/api/src`; the mechanism is chosen at that story's SPECIFICATION.

#### D-05-11

> - **Decision:** The database also refuses `TRUNCATE app.goal_progress_events` with an error: a
>   statement-level `BEFORE TRUNCATE` trigger added by US-05-08-api next to the row trigger of
>   D-05-09. No test cleanup truncates the table; it removes only its own Workspaces' Events.

#### D-05-10 — Hands off to

> - **Hands off to:** EPIC-09 (the account-deletion story chooses how it removes Progress Events
>   past the triggers of D-05-09 and D-05-11, and amends D-05-09 then)

### docs/adr/ADR-011-workspace-scoping.md

#### Decision — Resolution

> - **Resolution.** The `workspaces` module publishes one application contract that returns the
>   caller's Workspace for a `userId` inside the caller's transaction. A use case takes
>   `principal.userId` (`@CurrentPrincipal()`, api-patterns §8), resolves the Workspace through that
>   contract, and passes `workspaceId` on. No endpoint accepts a Workspace ID from the URL, query or
>   body.

#### Decision — Ownership column

> - **Ownership column.** Every table that holds Workspace data carries `workspace_id uuid NOT NULL`
>   with a foreign key to `app.workspaces` — child tables too (a Goal, a Contribution, a Progress
>   Event, a plan version, a Reflection), not only the root of an aggregate.

#### Consequences — account deletion

> - Account deletion (FR-046, EPIC-09) can delete by `workspace_id` in every module.

### docs/adr/ADR-014-weeks-module.md

#### Finalized state and the lock — assert open

> - A mutation of week-owned data calls "assert open" for every week it touches (both weeks of a
>   cross-week Contribution edit) before changing anything. The call ensures the row exists and
>   takes a shared row lock on it; a finalized week raises the module's error, which the caller
>   maps to its own `409` code (EPIC-04 "Week finalized").

#### Finalized state and the lock — lock order

> - Lock order, to avoid deadlocks: week rows first, in ascending `week_start`, then the module's
>   own rows. This extends api-patterns §1.

### docs/adr/ADR-008-api-error-format.md

#### Decision — Status → typical code

> - **Status → typical code:** `400 validation_failed` (with `fieldErrors`), `401` for
>   authentication failures (`invalid_credentials`, `session_invalid`), `403 forbidden`,
>   `404 <resource>_not_found`, `409` for conflicts (`email_already_registered`), `422` for a
>   business rule refusing a valid request, `429 rate_limited`, `500 internal_error`.

## Existing code

| What | Where | Use |
| --- | --- | --- |
| `workspaces` module: `CallerWorkspace.of(userId, tx)`, `PersonalWorkspaces`, port `WorkspaceRepository` (`createPersonal`, `findWorkspaceIdOf`), `PrismaWorkspaceRepository` | `apps/api/src/modules/workspaces/{application,infrastructure,contracts}/`, `workspaces.module.ts` | Add the revision read to the port, adapter and contract; module has no `presentation/` yet (create it) |
| `Workspace` model (`id`, `kind`, `createdAt`), `@@map("workspaces")` | `apps/api/prisma/schema.prisma` | Add the revision field (`@map`, pattern 06) |
| Tables with `workspace_id` (each migration under `prisma/migrations/`): `memberships` (owned by `workspaces`), `projects`, `goals`, `goal_transitions`, `goal_progress_events`, `workspace_time_zones`, `weeks`, `contributions` | migrations `…_add_registration_workspaces` … `…_add_goal_progress_events` | AC-1/AC-2: one trigger each; `memberships` counts too |
| Hand-written trigger migration (header comment, named function, fixed SQLSTATE) | `prisma/migrations/20261212134755_refuse_goal_progress_event_changes/migration.sql` | Precedent for the new migration (pattern 06 last bullet) |
| Catalog test of triggers (`pg_trigger`) | `src/modules/goals/infrastructure/goal-progress-events-immutability.int-spec.ts` | Precedent for AC-2's catalog query |
| Migration/backfill tests (`information_schema.columns`, `TEMP` table) | `src/modules/weeks/infrastructure/workspace-time-zones-migration.int-spec.ts`, `src/modules/identity/infrastructure/users-time-zone-migration.int-spec.ts` | Precedent for AC-4 (pattern 06 three-statement column add) |
| Protected GET template: `SessionGuard`, `@CurrentPrincipal()`, `Cache-Control: no-store`, `ApiUnauthorizedResponse` with `SESSION_CODES` | `src/modules/weeks/presentation/weeks.controller.ts` | Copy the shape for the revision read |
| `cleanIdentity()` deletes memberships first (`RETURNING workspace_id`), then `weeks`, `workspace_time_zones`, `contributions`, Progress Events via `deleteProgressEventsOf` (disables only `goal_progress_events_refuse_row_change`), `goal_transitions`, `goals`, `projects`, then workspaces | `test/support/identity-fixtures.ts` (≈ l. 348–440), `test/support/goal-fixtures.ts` | Every delete here fires the new triggers on a Workspace row that still exists |
| Raw inserts into `app.workspaces` (`(kind)` or `VALUES ($1)`) | `test/support/project-fixtures.ts:31`, `src/workflows/registration/register-account.int-spec.ts:298`, `continue-with-google.int-spec.ts:971`, `src/modules/identity/infrastructure/users-time-zone-migration.int-spec.ts:172`, `src/modules/weeks/infrastructure/workspace-time-zones-migration.int-spec.ts:51,76`; prod: `PrismaWorkspaceRepository.createPersonal` | AC-4: each must still work once the column exists |
| OpenAPI generation and drift test | `pnpm --filter @archipelago/api openapi:generate` → `packages/api-client/openapi.json`, `test/openapi.e2e-spec.ts` | Pattern 07: the new endpoint commits both |

## Answered by the repository

| # | Question | Answer | Source |
| --- | --- | --- | --- |
| R1 | Which module owns the column and the read? | `workspaces`: column on `app.workspaces`, contract method, `presentation/` endpoint | D-05-20; story Notes; module map `workspaces` row |
| R2 | Is a new ADR needed before work starts? | No. D-05-20 is the owner's approval of the cross-module trigger write (AGENTS.md §3.12); the ADR-011 amendment, the module map row and pattern 06 line are promoted at HUMAN_ACCEPTANCE | D-05-20 Owned by; story Notes |
| R3 | Can `workspaces` import `identity` contracts for `SessionGuard` without a cycle? | Yes. `identity` imports nothing from `workspaces` (`identity.module.ts` imports Config, Database, Email, Outbox only); `weeks` already does the same | `src/modules/identity/**`; pattern 08 |
| R4 | Does the request name a Workspace? | No. Resolved with `CallerWorkspace.of(principal.userId, tx)`; no id from URL, query or body; no session → `401` (`session_invalid` / `session_expired`) | ADR-011 Resolution; ADR-008; pattern 08 |
| R5 | Does any read path insert into a `workspace_id` table (so a GET would bump)? | No. Week rows are inserted only by `WeekRepository.lockShared` (`INSERT … ON CONFLICT DO NOTHING` then `FOR SHARE`), called only from `WeekLock.assertOpen` in mutations (`update-goal-progress.ts`, `contribution-gate.ts`); `finalizedOf`, `GET /weeks/today`, `GET /weeks/of` do not insert | `prisma-week-repository.ts`; pattern 01 |
| R6 | Where does the first write of a mutation happen relative to ADR-014's lock order? | At the start: `assertOpen` may INSERT a missing week row before the Project/Goal `FOR SHARE` locks and the module's own write, so an immediate trigger on `weeks` would take the Workspace row lock first. Mutations already hold Goal/Project `FOR SHARE` while a concurrent progress write UPDATEs the Goal. Lock cost and deadlock freedom are settled at SPECIFICATION (story Notes) | ADR-014 lock order; `update-goal-progress.ts` l. 47–93; `goal-repository.ts` l. 168 |
| R7 | Which existing paths commit with zero rows written? | Target-state repeat of a transition (`updateMany` count 0 → 200), the `requestId` repeat of Create (`ON CONFLICT … DO NOTHING`), and the week-row `ON CONFLICT DO NOTHING`. A row-level trigger does not fire on them; a statement-level one does. Choice settled at SPECIFICATION | pattern 01; NFR-003 (cont., D30) |
| R8 | Do the Progress Event triggers interact? | `BEFORE UPDATE OR DELETE` refuses first, so a refused change never bumps; test cleanup disables only `goal_progress_events_refuse_row_change` around its `DELETE`, so the revision trigger still fires there. AC-4 keeps both triggers of D-05-09/D-05-11 | D-05-09, D-05-11; pattern 03 |
| R9 | Is `app.workspaces` itself a trigger target? | No: it has `id`, not `workspace_id`; AC-2 lists tables with a `workspace_id` column | schema.prisma; AC-2 |
| R10 | Column add on a table with rows? | Pattern 06: nullable `ADD COLUMN`, backfill `UPDATE`, `SET NOT NULL`; "no default is kept unless the spec sets one". Without a kept default every insert in the raw-insert list above (and `createPersonal`) breaks, so the spec decides the default | pattern 06; AC-4 |
| R11 | Account deletion? | Out of scope: EPIC-09 deletes by `workspace_id` past these triggers and checks they do not stop it | D-05-20 Hands off; D-05-10; ADR-011 Consequences |
| R12 | Test levels | Triggers, rollback, isolation between Workspaces and the catalog check: `*.int-spec.ts`; endpoint status codes and `401`: `test/*.e2e-spec.ts`; use case with fake port: unit | pattern 03 |

## Questions for the human

None. The open points are engineering choices the story Notes assign to SPECIFICATION, with the
facts above: the column type and how it changes (counter or timestamp, ADR-006 if a timestamp),
the kept default (R10), row- or statement-level triggers (R7), the lock cost and deadlock freedom
under ADR-014 and D-04-12 (R6; e.g. when in the transaction the Workspace row is written), the
response shape and route name, and how `cleanIdentity()` meets the triggers (R8).

## Needs an ADR

None. D-05-20 is the owner's approval under AGENTS.md §3.12 of the trigger's write into
`app.workspaces` from other modules' tables; its ADR-011 amendment (or short ADR) is promoted at
this story's HUMAN_ACCEPTANCE, never written by a stage.

## Drift

- ADR-011 does not yet allow a write into `app.workspaces` from other modules' tables; D-05-20
  approves exactly that and owns the amendment (above). Not a conflict for this story.
- The module map `workspaces` row ("Workspace, Membership; resolves the caller's Workspace") and
  its dependency list do not name the revision, the `workspaces → identity` contract edge or a
  `presentation/` endpoint; updated at HUMAN_ACCEPTANCE.
