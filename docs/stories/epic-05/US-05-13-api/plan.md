---
artifact_type: implementation_plan
story: US-05-13-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-12-14T15:16:31Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-05/US-05-13-api/story.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-13-api/context.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-13-api/spec.md, version: 3 }
  - { path: docs/stories/epic-05/US-05-13-api/spec-review.md, version: 3 }
risk: high
---

# US-05-13-api — Plan

## Approach

Two migrations: the `revision bigint NOT NULL DEFAULT 0` column (pattern 06's three statements),
and a hand-written function `workspaces_bump_revision()` with one deferred row-level constraint
trigger per `app` table with `workspace_id` (spec → Persistence). Everything else is a thin read
inside module `workspaces`: one port method, its Prisma adapter, the use case
`GetWorkspaceRevision`, a `presentation/` controller with a response DTO, and an export in
`contracts/` (D-05-20). The trigger does all the bumping, so no write path under `src` changes.
That is the smallest design that covers every write, present and future, and the catalog test
(AC-2) forces every future table to get the trigger. Existing test code changes only in the
four places spec AC-6 names (Impact, matrix AC-6).

## Changes

| # | File (create / modify) | What and why | AC |
| --- | --- | --- | --- |
| 1 | `apps/api/prisma/schema.prisma` (modify) | `model Workspace`: add `revision BigInt @default(0)`, with a `///` line naming D-05-20 and saying the column is written only by the trigger | AC-5 |
| 2 | `apps/api/prisma/migrations/<ts>_add_workspaces_revision/migration.sql` (create) | Run `prisma migrate dev --create-only --name add_workspaces_revision`, then hand-split Prisma's single `ADD COLUMN … NOT NULL DEFAULT 0` into the spec's three statements (Persistence → Migration 1). Use unqualified `"workspaces"` so M can run it on a TEMP table. Only this SQL goes in the folder. The `--name` gives the suffix `_add_workspaces_revision` that M finds the folder by; no other migration may end with it | AC-5 |
| 3 | `apps/api/prisma/migrations/<ts>_bump_workspace_revision/migration.sql` (create) | Created with `--create-only --name bump_workspace_revision` after #2, so its timestamp is later. Hand-written: a header comment (D-05-20, why the trigger is deferred, the one-Workspace premise), `CREATE FUNCTION workspaces_bump_revision()` and the eight `CREATE CONSTRAINT TRIGGER <table>_bump_workspace_revision`, exactly as spec → Persistence → Migration 2 | AC-1, AC-2, AC-7 |
| 4 | Prisma client (regenerate) | `pnpm --filter @archipelago/api prisma:generate`; never edited | AC-5 |
| 5 | `apps/api/src/modules/workspaces/application/workspace-repository.ts` (modify) | Port gains `abstract revisionOf(workspaceId: string, tx: TransactionContext): Promise<string>`, the decimal text of `revision` | AC-3 |
| 6 | `apps/api/src/modules/workspaces/infrastructure/prisma-workspace-repository.ts` (modify) | `revisionOf`: typed client `workspace.findUniqueOrThrow({ where: { id }, select: { revision: true } })`, then `.toString()`. No raw SQL, because `bigint` is not a raw-only column under pattern 06. A missing row throws, which ends as `500` (spec → Errors) | AC-3 |
| 7 | `apps/api/src/modules/workspaces/application/get-workspace-revision.ts` (create) | `class GetWorkspaceRevision { constructor(unitOfWork: UnitOfWork, callerWorkspace: CallerWorkspace, workspaces: WorkspaceRepository); execute(command: { userId: string }): Promise<{ revision: string }> }`. One `unitOfWork.run`: `callerWorkspace.of`, then `revisionOf` in the same `tx`. No catch, no log. Same shape as `weeks/application/get-today.ts` | AC-3 |
| 8 | `apps/api/src/modules/workspaces/contracts/index.ts` (modify) | Re-export `GetWorkspaceRevision` (spec Open points 3) | AC-3 |
| 9 | `apps/api/src/modules/workspaces/presentation/workspace-revision.response.dto.ts` (create) | `WorkspaceRevisionResponseDto { revision!: string; static from(r: { revision: string }): WorkspaceRevisionResponseDto }`. `@ApiProperty({ type: String, pattern: '^[0-9]+$', example: '42' })`. Mirrors `week.response.dto.ts` | AC-3 |
| 10 | `apps/api/src/modules/workspaces/presentation/workspace.controller.ts` (create) | `@ApiTags('workspace') @Controller('workspace') class WorkspaceController`, with `@Get('revision')` → `getWorkspaceRevision(@CurrentPrincipal() principal)`. Decorators as spec → Endpoints, with local `NO_STORE` / `SESSION_CODES` constants copied in the shape of `weeks.controller.ts`. Imports from `identity/contracts` only | AC-3, AC-4 |
| 11 | `apps/api/src/modules/workspaces/presentation/.gitkeep` (delete) | The folder now has files (spec Open points 4) | — |
| 12 | `apps/api/src/modules/workspaces/workspaces.module.ts` (modify) | `imports: [DatabaseModule, IdentityModule]`, `controllers: [WorkspaceController]`, `provide(GetWorkspaceRevision, [UnitOfWork, CallerWorkspace, WorkspaceRepository])`, and add `GetWorkspaceRevision` to `exports` | AC-3, AC-4 |
| 13 | `packages/api-client/openapi.json`, `packages/api-client/src/generated/**` (regenerate) | `pnpm --filter @archipelago/api openapi:generate` (pattern 07). `src/index.ts` is not touched: its alias list is not per operation | AC-3 |
| 14 | `apps/api/test/support/identity-fixtures.ts` (modify, **TEST_FIRST**) | `deleteProgressEventsOf`: `SET CONSTRAINTS ALL IMMEDIATE` right after `BEGIN` (spec → Test cleanup). It is a no-op before #3 exists, so TEST_FIRST owns it, and the doc comment gets one line saying why | AC-6 |

`AppModule` does not change. `WorkspacesModule` is already in the graph through `ProjectsModule`,
`WeeksModule` and others, so Nest registers its controller. The e2e test E proves the route
exists.

## Impact

- **Port fakes that break typecheck.** `src/workflows/registration/register-account.int-spec.ts`
  (≈ l. 293–302) and `continue-with-google.int-spec.ts` (≈ l. 966–975) cast an object literal
  `as WorkspaceRepository`. A scratch `tsc` probe confirmed TS2352 once the port has
  `revisionOf`. **TEST_FIRST** adds `revisionOf: async () => '0'` to both literals. That compiles
  before and after #5. These are two of the four edits spec AC-6 names. They are setup only: no
  expectation, call count or case changes. Every other fake, in `src` and `test/support`, casts
  `as unknown as WorkspaceRepository` and is unaffected.
- **Module graph.** `WorkspacesModule → IdentityModule` is new. `identity` imports nothing from
  `workspaces` (R3), so there is no cycle. Every module and test module that loads
  `WorkspacesModule` (`ProjectsModule`, `GoalsModule`, `ContributionsModule`, `WeeksModule`,
  `RegistrationModule`) already imports `IdentityModule`. `projects/goals/contributions-test-module`
  wire their providers by hand and do not import `WorkspacesModule`.
- **Prisma `Workspace` rows.** No `workspace.find*` under `src` or `test` reads the row without a
  `select`, and `createPersonal` selects only `id`, so no `BigInt` reaches JSON. Raw `pg` reads
  of `app.workspaces` (`SELECT w.*`) get `revision` as a string and assert only `id`/`kind`
  (checked in the code at PLANNING).
- **Raw `INSERT INTO app.workspaces`** in fixtures and int specs keep working through the kept
  default (AC-5).
- **Every write path** (Projects, Goals, Progress, Contributions, weeks, registration) keeps its
  code. Each commit now also runs one primary-key `UPDATE` per written row. The existing lock
  tests (`lock_timeout` in `weeks`, `projects`, `goals` int specs) hold and wait for locks
  before commit only, so the commit-time bump does not reach them. Must not change: the D-05-09
  and D-05-11 triggers, and `cleanIdentity()` (autocommit deletes, no edit).
- **`goal-progress-events-immutability.int-spec.ts`**: `BOTH_ON` gains a key (matrix `update`
  row).
- **OpenAPI:** one new operation, `getWorkspaceRevision`, and one new schema. Nothing existing
  changes. `test/openapi.e2e-spec.ts` stays green once #13 is regenerated.
- **Spec-review F7** (`bigint`-as-string vs an `integer` number) is left to the owner at the
  gate. The plan follows the approved spec (string).
- **Spec-review F10** (D-04-12 item 3 not quoted): the bump runs at commit, after the quoted
  ADR-014 order and every lock after it, so the citation adds no step to this plan.

## Patterns

| § | Topic | How the plan follows it (Changes #) |
| --- | --- | --- |
| §1 | Unit of Work | The read is one short `UnitOfWork.run`. `prismaClientOf(tx)` is used only in the adapter. No catch inside it. The bump lives in the writer's own transaction, never in an async handler (#6, #7) |
| §3 | Tests | Unit U uses `PassThroughUnitOfWork` and literal fakes. Triggers, catalog, rollback, locks and migration go in `*.int-spec.ts` next to `workspaces/infrastructure`. HTTP goes in `test/*.e2e-spec.ts`. Cleanup goes through `cleanIdentity()`/`deleteProgressEventsOf` only. Every user is tracked (#14, matrix) |
| §6 | Persistence | The column add uses three statements with the default the spec keeps, proven on a TEMP table plus an `information_schema` check. The trigger is hand-written SQL in a `--create-only` migration with a header comment and a named function (#2, #3). Prisma naming: `revision` is already snake_case, so no `@map` (#1). No log line |
| §7 | HTTP / OpenAPI | Unmapped `MembershipMissingError` and P2025 end as `500 internal_error` from the filter. OpenAPI comes from decorators, and the regenerated client is committed (#9, #10, #13) |
| §8 | Authentication | `SessionGuard` + `@CurrentPrincipal()` from `identity/contracts`. The Workspace comes only from `CallerWorkspace.of`. The module imports `IdentityModule` (#10, #12) |
| §4 | ADR-011 | No Workspace ID is taken from the request. The cross-module trigger write is approved by D-05-20 (ADR amendment at HUMAN_ACCEPTANCE) (#3, #10) |

The code checks turned up nothing new:

- No helper in `src/common/` already does this.
- `provide()` and `PassThroughUnitOfWork` are reused.
- Fixtures are reused: `createUserWithWorkspace`, `insertProject`, `insertGoal`,
  `insertGoalTransition`, `insertProgressEvent`, `insertWeek`, `insertContribution`, `db()`.
- Every new file sits in its layer.
- No import that "Backend rules" forbid.

## Migration (`app`)

- **#2 `add_workspaces_revision`.** Adds a column to a table that holds rows. Every existing row
  gets `0`. Not destructive.
- **#3 `bump_workspace_revision`.** Adds a function and eight triggers. No data change. No
  existing trigger, CHECK, FK or index changes.
- **Applied locally:** `pnpm db:up`, then `pnpm --filter @archipelago/api exec prisma migrate dev`
  on the dev database. `archipelago_test` is migrated by the `globalSetup` of `test:int` and
  `test:e2e`.
- **Rollback.** Before release, a newer migration drops the triggers and the function, then the
  column. No destructive step is planned.

## Decisions

- **No new library, and no new project-wide convention.** Each rule this story adds is listed
  for promotion in spec Open points 2:
  - the deferred constraint trigger
  - no `SET CONSTRAINTS … IMMEDIATE` under `src`
  - the cleanup step
- **Adapter read:** the typed Prisma client plus `BigInt.toString()`, not raw SQL. The typed
  client covers it, and pattern 06 keeps raw SQL for calendar dates.
- **The route is registered through the existing module graph**, not by adding `WorkspacesModule`
  to `AppModule`. That keeps the change minimal (AGENTS.md §5).
- **ADR:** none needed before the work starts. D-05-20 is the owner's approval (context → Needs
  an ADR).

## AC → test matrix

Files: T = `apps/api/src/modules/workspaces/infrastructure/workspace-revision-triggers.int-spec.ts`,
M = `apps/api/src/modules/workspaces/infrastructure/workspaces-revision-migration.int-spec.ts`,
U = `apps/api/src/modules/workspaces/application/get-workspace-revision.spec.ts`,
E = `apps/api/test/workspace-revision.e2e-spec.ts`.

| AC | Test level | Test file | Cases (incl. boundaries) |
| --- | --- | --- | --- |
| AC-1 | integration | T | For each of the 8 tables: insert, update and delete in W each raise W's revision after commit, and V's stays the same. **`memberships`:** memberships are unique per user (`@@unique([userId])`), so create a second tracked user with `createUser` (no Workspace), insert their membership into W raw, and update or delete that user's membership, never the owner's, because `cleanIdentity()` finds Workspaces through the owner's membership. **`goal_progress_events`:** insert, and delete only through `deleteProgressEventsOf([W])`. Moving a `projects` row with no Goals from W to V raises both. A rolled-back insert leaves the revision unchanged. Also unchanged: an `ON CONFLICT DO NOTHING` week insert that inserts nothing, an `UPDATE` that matches no row, and a Progress Event `UPDATE` that D-05-09 refuses. W and V each belong to a tracked user (`createUserWithWorkspace`) |
| AC-2 | integration | T | Join `information_schema.columns` with `information_schema.tables` (`table_schema = 'app'`, `table_type = 'BASE TABLE'`) and `pg_trigger` on `tgfoid = 'app.workspaces_bump_revision'::regproc`. Each table has exactly one matching trigger with `tgenabled = 'O'`, `tgdeferrable`, `tginitdeferred`, and `tgtype` bits for row, AFTER, INSERT, UPDATE and DELETE. Nothing is missing, and the list contains the eight tables of spec → Persistence (a superset passes, so a later table with its trigger needs no edit here). Then, in `BEGIN … ROLLBACK`: `CREATE TABLE app.<probe>(workspace_id uuid)` makes the same query report exactly the probe |
| AC-3 | unit | U | Resolves the Workspace through `CallerWorkspace` with the given `userId`. Reads `revisionOf` in the same `tx`, inside one `run`. Answers exactly `{ revision }`. `MembershipMissingError` propagates unchanged, and `revisionOf` is not called |
| AC-3 | e2e | E | `200`, `Cache-Control: no-store`, the body has exactly the key `revision`, it matches `^[0-9]+$`, and it equals the DB value. `POST /projects` changes it. A second `POST /projects/:id/archive` leaves it equal to the read after the first. So does a second `POST /contributions` with the same `requestId`. The OpenAPI document's `getWorkspaceRevision` has no `parameters` and no `requestBody` |
| AC-4 | e2e | E | `401 session_invalid` with no `Authorization`, with a malformed token, and with a revoked session. `401 session_expired` past the idle limit: set `FakeClock` before sign-in (pattern 03) |
| AC-5 | integration | M | Find Migration 1's folder under `prisma/migrations/` by the suffix `_add_workspaces_revision` (exactly one match; never a fixed timestamp) and read its `migration.sql`. Run it on a TEMP `workspaces (id uuid, kind text)` with rows, under `SET LOCAL search_path TO pg_temp`, in a rolled-back transaction: every row ends up with `0`. `information_schema.columns` for `app.workspaces.revision`: `bigint`, `NOT NULL`, default `0`. A raw `INSERT INTO app.workspaces (kind) VALUES ('PERSONAL')` gets `0`, deleted afterwards or rolled back |
| AC-6 | update integration | `apps/api/src/modules/goals/infrastructure/goal-progress-events-immutability.int-spec.ts` | `BOTH_ON` gains `goal_progress_events_bump_workspace_revision: 'O'`. The existing `deleteProgressEventsOf (AC-4)` cases then prove that every trigger stays on, scope is kept, and nothing is `ALTER`ed when nothing matches |
| AC-6 | integration + e2e + unit | every existing suite | Full `test`, `test:int` and `test:e2e` pass. The only edits to existing test code are the four of spec AC-6: the `BOTH_ON` key (row above), the `SET CONSTRAINTS ALL IMMEDIATE` step (#14), and the `revisionOf` stub in `register-account.int-spec.ts` and in `continue-with-google.int-spec.ts` (Impact) |
| AC-7 | integration | T | Seed W's Project and Goal committed first; the Contribution has no FK to `weeks`, so T1 never waits on T2's week row. Two pooled clients, `SET LOCAL lock_timeout = '5s'` on both. Read `SHOW deadlock_timeout` and assert only that it is below that `lock_timeout` (its value is not asserted; `app_user` cannot set it). Steps: (1) T2 inserts a week row. (2) T1 takes the Goal `FOR SHARE` and inserts a Contribution. (3) T2 starts an `UPDATE` of the Goal without awaiting it. (4) T1 commits, then T2's update resolves and T2 commits. No `40P01` and no `55P03`. The revision rose by at least 2. Before each commit, a read inside the writing transaction shows the old value |

No manual check: every AC is automated.

## Checks

Run in this order, against `archipelago_test` where a database is needed:

1. `pnpm --filter @archipelago/api prisma:generate`
2. `DATABASE_URL=<archipelago_test url> pnpm --filter @archipelago/api exec prisma migrate diff --from-config-datasource --to-schema prisma/schema.prisma --exit-code`
   → exit 0, "No difference detected". This follows earlier stories: `--from-migrations` needs
   a shadow database in Prisma 7. It also shows that Prisma ignores the constraint triggers.
3. `pnpm --filter @archipelago/api openapi:generate`, then `git status` on `packages/api-client`
   → only the new operation and schema.
4. `pnpm --filter @archipelago/api test:int`, then `pnpm --filter @archipelago/api test:e2e`
   (one after the other, pattern 03).
5. `pnpm turbo run lint typecheck test --filter=@archipelago/api --filter=@archipelago/api-client`
6. `node scripts/pattern-check.mjs --gate`
