---
artifact_type: specification
story: US-05-13-api
layer: api
version: 3
status: APPROVED
updated_at: 2026-12-14T15:10:40Z
produced_by: spec-writer
inputs:
  - { path: docs/stories/epic-05/US-05-13-api/story.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-13-api/context.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-13-api/clarification.md, version: 1 }
feedback:
  - { at: 2026-12-14T14:50:43Z, from: SPEC_REVIEW, key: changes_required }
  - {
      at: 2026-12-14T15:08:54Z,
      from: HUMAN_PLAN_APPROVAL,
      comment: 'Address plan v1 remarks 1-3: AC-6 names the two revisionOf stubs; AC-7 asserts deadlock_timeout < lock_timeout, not 1s; test M finds the migration by suffix *_add_workspaces_revision',
    }
risk: high
---

# US-05-13-api — Keep a Workspace revision that every Workspace write bumps

## Summary

`app.workspaces` gets a `revision` counter. A deferred PostgreSQL constraint trigger on each of the
eight `app` tables with `workspace_id` raises it when the writing transaction commits. A new
protected `GET /api/v1/workspace/revision` returns the caller's current revision, so the web poll
(US-05-16-web) can tell cheaply that what a tab shows is old (D-05-18 (2), D-05-20).

## Acceptance criteria

- **AC-1** Given Workspaces W and V, when a row of any of the eight tables (Design → Persistence)
  with `workspace_id = W` is inserted, updated or deleted and the transaction commits, then
  W's `revision` is greater than before and V's is unchanged. An `UPDATE` that changes a row's
  `workspace_id` from W to V raises both W's and V's. If the transaction rolls back, W's
  `revision` stays the same. A statement that writes no row leaves it unchanged (an
  `ON CONFLICT DO NOTHING` that inserts nothing, an `UPDATE`/`DELETE` matching no row, a Progress
  Event change the D-05-09 trigger refuses). On `goal_progress_events` the D-05-09 trigger refuses
  UPDATE and DELETE, so only its INSERT and the cleanup DELETE through `deleteProgressEventsOf`
  raise W's revision. _(D-05-20; NFR-003; D-05-09; story AC-1)_
- **AC-2** Given the catalog of `archipelago_test`, when the int test lists every table of schema
  `app` that has a `workspace_id` column, then each table has exactly one enabled trigger that
  calls `app.workspaces_bump_revision()` and is row-level, `AFTER INSERT OR UPDATE OR DELETE`,
  `DEFERRABLE INITIALLY DEFERRED`. The same check run inside a rolled-back transaction, after a
  probe table `app.<probe>(workspace_id uuid)` is created without the trigger, reports that
  probe table as missing. _(D-05-20; story AC-2)_
- **AC-3** Given a signed-in user, `GET /api/v1/workspace/revision` returns `200` with
  `Cache-Control: no-store` and `{ revision }` equal to the caller's Workspace's current
  `revision`. The Workspace is resolved only through `CallerWorkspace.of(principal.userId, tx)`.
  After the user creates a Project through the API, the next read returns a different value.
  Repeats that write nothing leave it unchanged: a second Archive of an archived Project, and a
  second Contribution create with the same `requestId`. The operation has no path, query or
  body parameter. _(NFR-002; NFR-003 (cont., D30); ADR-016; ADR-011 Resolution; D-05-18 (2);
  D-05-20; story AC-3)_
- **AC-4** Given no valid session (no `Authorization`, a malformed or revoked token, a session
  past its limits), `GET /api/v1/workspace/revision` answers `401` with `session_invalid` or
  `session_expired` (pattern 08). _(NFR-002; ADR-008; story AC-3)_
- **AC-5** When the migrations run, every existing `app.workspaces` row has `revision = 0`.
  `revision` is `bigint NOT NULL DEFAULT 0`, so `createPersonal` and every raw
  `INSERT INTO app.workspaces` of `context.md` → Existing code work unchanged. _(story AC-4;
  pattern 06; R10)_
- **AC-6** With the triggers in place, every existing api suite (`test`, `test:int`, `test:e2e`)
  passes: Projects, Goals, Progress, Contributions, weeks, registration and cleanup. Both
  Progress Event triggers of D-05-09 and D-05-11 stay as they are, enabled, and keep refusing.
  `cleanIdentity()` and `deleteProgressEventsOf` still remove only their own rows and leave every
  trigger on. Existing test code changes in exactly four places (Design → Test cleanup, Existing
  tests): the `BOTH_ON` key in `goal-progress-events-immutability.int-spec.ts`, the
  `SET CONSTRAINTS ALL IMMEDIATE` step in `deleteProgressEventsOf`, and a
  `revisionOf: async () => '0'` stub in the `as WorkspaceRepository` fake of each of
  `register-account.int-spec.ts` and `continue-with-google.int-spec.ts`. _(story AC-4; NFR-003;
  D-05-09; D-05-11)_
- **AC-7** Given two transactions on one Workspace, in this order: (1) T2 inserts a week row;
  (2) T1 takes a Goal `FOR SHARE` and inserts a Contribution; (3) T2 `UPDATE`s that Goal and
  waits; (4) T1 commits. Then neither fails (no `40P01`, no `55P03`): T2 goes on and commits,
  and the revision has risen by at least two. An immediate trigger would deadlock at step 3.
  Before its commit, a transaction that has written sees the revision unchanged: the Workspace
  row is locked only at commit. _(story Notes: lock cost under ADR-014 and D-04-12; NFR-003)_

## Out of scope

- The web poll, its BFF route and interval: US-05-15-web, US-05-16-web (D-05-18 (2), D-05-21,
  D-05-24).
- Account deletion past the revision triggers (EPIC-09, D-05-20 Hands off, D-05-10, ADR-011
  Consequences); it meets the rule of Open points 1.
- `TRUNCATE` of a Workspace table. No path under `src` truncates one, and PostgreSQL has no
  constraint trigger on `TRUNCATE`; story AC-1 names insert, update and delete only.
- `app.workspaces` itself gets no trigger: it has no `workspace_id` (R9). A new Workspace starts
  at `0`; its first Membership raises it.
- Returning the revision in mutation responses: no AC asks for it (US-05-16-web's SPECIFICATION).
- Writing `docs/adr/`, the module map or `apps/api/docs/`: promoted at HUMAN_ACCEPTANCE
  (D-05-20 Owned by; Open points 2).
- Shared validation vectors: the endpoint takes no input.

## Design — api

### Endpoints

| Method | Path                         | Auth                                        | Success                                             |
| ------ | ---------------------------- | ------------------------------------------- | --------------------------------------------------- |
| `GET`  | `/api/v1/workspace/revision` | `SessionGuard` + `@CurrentPrincipal()` (§8) | `200`, header `Cache-Control: no-store`, body below |

- Controller `WorkspaceController` in `workspaces/presentation/workspace.controller.ts`,
  `@Controller('workspace')`. The singular `workspace` means the caller's Workspace; no ID is in
  the path (ADR-011 Resolution).
- Swagger follows `weeks.controller.ts`: `@ApiTags('workspace')`, `@ApiBearerAuth()`,
  `@ApiOperation({ operationId: 'getWorkspaceRevision' })`,
  `@ApiOkResponse({ type: WorkspaceRevisionResponseDto, headers: NO_STORE })`,
  `@ApiUnauthorizedResponse({ type: ApiErrorBody, description: SESSION_CODES })`.
- OpenAPI is regenerated and committed with `src/generated` (pattern 07). `test/openapi.e2e-spec.ts`
  stays green.

### Request DTO

None. No path, query or body parameter; the controller reads only the principal.

### Response DTO

`WorkspaceRevisionResponseDto` (`workspaces/presentation/workspace-revision.response.dto.ts`):

| Field      | Type     | OpenAPI                               | Meaning                                                                                      |
| ---------- | -------- | ------------------------------------- | -------------------------------------------------------------------------------------------- |
| `revision` | `string` | `type: string`, `pattern: '^[0-9]+$'` | Decimal text of the `bigint` counter. Opaque: a client only compares two values for equality |

A string because a `bigint` can pass `Number.MAX_SAFE_INTEGER` and a JS `bigint` cannot go
through `JSON.stringify`. No Workspace ID and no other field.

### Errors

| Status | Code                                  | When                                                                                          |
| ------ | ------------------------------------- | --------------------------------------------------------------------------------------------- |
| `401`  | `session_expired` / `session_invalid` | Guard failure, pattern 08 (D-01-24)                                                           |
| `500`  | `internal_error`                      | `MembershipMissingError` (pattern 08: an invariant breach). Unmapped, as in the other modules |

No `403` or `404`: no resource ID is accepted.

### Authorization

- Any signed-in user. The Workspace comes only from `CallerWorkspace.of(principal.userId, tx)`
  (ADR-011 Resolution, NFR-002); a client cannot name another Workspace.
- `WorkspacesModule` imports `IdentityModule` for `SessionGuard`. No cycle: `identity` imports
  nothing from `workspaces` (R3).

### Application and contract (module `workspaces`)

| Element  | File                                            | Signature / job                                                                                                                                                                      |
| -------- | ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Port     | `application/workspace-repository.ts`           | `abstract revisionOf(workspaceId: string, tx: TransactionContext): Promise<string>`: decimal text of `revision`                                                                      |
| Adapter  | `infrastructure/prisma-workspace-repository.ts` | Reads `revision` of the row (`revision::text` in raw SQL, or Prisma `BigInt` → `toString()`). The Workspace exists whenever a Membership names it (FK)                               |
| Use case | `application/get-workspace-revision.ts`         | `GetWorkspaceRevision.execute({ userId }): Promise<{ revision: string }>`. One short `UnitOfWork.run` (pattern 01, a read): `CallerWorkspace.of`, then `revisionOf` in the same `tx` |
| Contract | `contracts/index.ts`                            | Re-exports `GetWorkspaceRevision`, the published read of the revision (D-05-20)                                                                                                      |
| Module   | `workspaces.module.ts`                          | `imports: [DatabaseModule, IdentityModule]`, provides and exports `GetWorkspaceRevision` (via `provide`) and registers `WorkspaceController`                                         |

The presentation layer only maps the result to the DTO. No log line is added.

### Domain rules

- The revision is a per-Workspace counter. It changes when a commit has written at least one
  row with that `workspace_id` (D-05-20). It never goes down; only its equality is meaningful
  to a client.
- `workspaces` owns the column and the read. D-05-20 is the owner's approval for the bump
  function, created in a migration, to write `app.workspaces` from triggers on other modules'
  tables (AGENTS.md §3.12). No code under `src` writes `revision`.

### Persistence

**Migration 1** `<ts>_add_workspaces_revision`. Pattern 06's three statements, plus the kept
default this spec sets (R10):

1. `ALTER TABLE "workspaces" ADD COLUMN "revision" BIGINT;`
2. `UPDATE "workspaces" SET "revision" = 0;`
3. `ALTER TABLE "workspaces" ALTER COLUMN "revision" SET NOT NULL, ALTER COLUMN "revision" SET DEFAULT 0;`

`schema.prisma` → `model Workspace`: `revision BigInt @default(0)` (already snake_case, no
`@map`). Prisma's diff of the schema against the migrated database stays empty.

**Migration 2** `<ts>_bump_workspace_revision`: hand-written SQL (`--create-only`, pattern 06
last bullet). Its header comment names D-05-20 and the reason for deferral.

- **Function** `workspaces_bump_revision() RETURNS trigger`, plpgsql,
  `SET search_path = app, pg_temp`; the body names `app.workspaces` schema-qualified.
  `UPDATE app.workspaces SET revision = revision + 1` for `NEW.workspace_id` on INSERT,
  `OLD.workspace_id` on DELETE, and on UPDATE for `NEW.workspace_id` and, when it differs,
  `OLD.workspace_id` (AC-1). Returns `NULL`. A deleted Workspace matches no row: no error.
- **Triggers**, one per table, each named `<table>_bump_workspace_revision`:
  `CREATE CONSTRAINT TRIGGER … AFTER INSERT OR UPDATE OR DELETE ON "<table>"`
  `DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION workspaces_bump_revision()`.
- **Tables:** `memberships`, `projects`, `goals`, `goal_transitions`, `goal_progress_events`,
  `workspace_time_zones`, `weeks`, `contributions`: every `app` table with `workspace_id`,
  checked against `information_schema.columns` of `archipelago_test` on 2026-12-14.

No index change (the bump updates by primary key). No existing trigger, CHECK or FK changes.

**Why row-level and deferred**

- **Row-level.** The bump fires only for rows actually written, so a zero-row commit (R7) leaves
  the revision unchanged (AC-1, AC-3). PostgreSQL allows constraint triggers only as
  `AFTER … FOR EACH ROW`; a scratch probe on PostgreSQL 18.6 rejected `FOR EACH STATEMENT`.
- **Deferred to commit.** An immediate trigger would lock the Workspace row (`FOR NO KEY UPDATE`)
  at the first write, which under ADR-014 can be `assertOpen`'s week-row INSERT, before the
  Project and Goal `FOR SHARE` locks (R6). A progress update would hold the Workspace row and wait
  to `UPDATE` a Goal that a Contribution mutation holds `FOR SHARE` while it waits for the
  Workspace row: a cycle (AC-7). Deferred, the bump runs at COMMIT, after every lock of ADR-014's
  order and of D-04-12 item 3, so the Workspace row is the last lock taken.
- **Premise: one Workspace per transaction.** Every `src` write path writes rows of one Workspace,
  so a transaction waiting for the Workspace row is already committing, and so is its holder, which
  asks for no other lock: no cycle. A transaction that writes rows of several Workspaces (the
  cleanup `DELETE … ANY($1)`, a future account deletion) queues bumps in row order, and two such
  transactions over shared Workspaces could deadlock at commit. Cleanup statements are autocommit
  over the test's own Workspaces, so none do today (Open points 1).
- **Other locks.** FK checks take `FOR KEY SHARE` on `workspaces`, which does not conflict with
  `FOR NO KEY UPDATE`. No code under `src` locks a `workspaces` row (`grep "FOR SHARE|FOR UPDATE"`).
- **Cost.** Each written row adds one primary-key `UPDATE` at commit. Commits of one Workspace
  serialize only for the length of their commit. Under `READ COMMITTED` a waiting bump re-reads
  the committed value, so no increment is lost (pattern 01).
- **Rollback.** A rolled-back transaction runs no deferred trigger.
- **Rule.** No code under `src` may run `SET CONSTRAINTS … IMMEDIATE`: it moves the lock back to
  the first write.

**Test cleanup** (R8; story Notes)

- `cleanIdentity()` runs each `DELETE` as its own autocommit statement. Each bump fires at that
  statement's commit, while the Workspace row still exists. The last statement,
  `DELETE FROM app.workspaces`, has no trigger. No change.
- `deleteProgressEventsOf` (`test/support/identity-fixtures.ts`) runs DISABLE, `DELETE`, ENABLE in
  one transaction. With the deferred trigger the `DELETE` leaves pending trigger events, and the
  ENABLE fails with "cannot ALTER TABLE … because it has pending trigger events" (scratch probe,
  PostgreSQL 18.6). It is the only `ALTER TABLE` under `src` and `test` (grep).
- **Required change:** right after `BEGIN`, run `SET CONSTRAINTS ALL IMMEDIATE`. The bump then
  fires at the end of the `DELETE`; the probe showed DISABLE, `DELETE`, ENABLE, COMMIT succeeding.
  Test support only, never under `src` (D-05-09, pattern 03). The helper still never truncates,
  never touches `session_replication_role`, and leaves the revision trigger enabled throughout.
  Proven by the existing `goal-progress-events-immutability.int-spec.ts` →
  `deleteProgressEventsOf (AC-4)` tests and AC-1's `goal_progress_events` DELETE case.

**Existing tests** (AC-6)

- `goal-progress-events-immutability.int-spec.ts`: `triggerStates()` reads every non-internal
  trigger of `goal_progress_events` and compares it with `BOTH_ON` using `toEqual`. The constraint
  trigger is not internal (`tgisinternal = false`), so `BOTH_ON` gains
  `goal_progress_events_bump_workspace_revision: 'O'`. Stricter, not looser: the four cleanup
  tests now also prove the revision trigger stays on.
- `src/workflows/registration/register-account.int-spec.ts` and `continue-with-google.int-spec.ts`
  each cast an object literal `as WorkspaceRepository` (not `as unknown as`); once the port has
  `revisionOf`, typecheck fails with TS2352. Each literal gains `revisionOf: async () => '0'`.
  Setup only: no expectation, call count or case changes. The `as unknown as` fakes need nothing.
- Any other existing test that breaks is `test_gap` or a defect, never a quiet edit.

### Side effects

None: no outbox event, no email. The bump is part of the writer's transaction (AGENTS.md §3.9),
not an asynchronous handler.

### Shared vectors

None (no request input).

### Tests (levels per pattern 03, R12)

Files (suggested): T = `src/modules/workspaces/infrastructure/workspace-revision-triggers.int-spec.ts`,
M = `src/modules/workspaces/infrastructure/workspaces-revision-migration.int-spec.ts`,
U = `src/modules/workspaces/application/get-workspace-revision.spec.ts`,
E = `test/workspace-revision.e2e-spec.ts`.

- **AC-1** int, T. Per table (`goal_progress_events`: INSERT, and DELETE via
  `deleteProgressEventsOf`): INSERT, UPDATE, DELETE each raise W's revision after commit; V's
  stays. A `projects` row without Goals moved from W to V by `UPDATE … SET workspace_id` raises
  both. Rolled-back write: unchanged. Zero-row `ON CONFLICT DO NOTHING`, no-match `UPDATE`,
  refused Progress Event `UPDATE`: unchanged.
- **AC-2** int, T. Catalog query joins `information_schema.columns` with `pg_trigger` by
  `tgfoid`; checks `tgenabled = 'O'`, `tgdeferrable`, `tginitdeferred`, `tgtype` bits (row,
  AFTER, INSERT/UPDATE/DELETE); no missing table. In a rolled-back transaction after a probe
  table is created, it reports exactly the probe (`app_user` may `CREATE` in `app`).
- **AC-3** unit, U: resolves through `CallerWorkspace`, reads in the same `tx`;
  `MembershipMissingError` propagates. e2e, E: `200`, `no-store`, `revision` matching `^[0-9]+$`
  equal to the DB value; `POST /projects` changes it; a second `POST /projects/:id/archive` and a
  second `POST /contributions` with the same `requestId` each leave it equal to the read after
  the first; the OpenAPI operation has no parameters.
- **AC-4** e2e, E: `401 session_invalid` (no header, malformed, revoked), `401 session_expired`.
- **AC-5** int, M. M finds Migration 1's folder under `prisma/migrations/` by the suffix
  `_add_workspaces_revision` (exactly one match), never by a fixed timestamp: the timestamp is
  set at IMPLEMENTATION. Its committed SQL on a TEMP `workspaces` table (pattern 06) gives
  every row `0`; `information_schema`: real column `bigint`, NOT NULL, default `0`; a raw
  `INSERT INTO app.workspaces (kind)` gets `0`.
- **AC-6** all existing suites: full `test`, `test:int`, `test:e2e` pass with only AC-6's four
  edits, `goal-progress-events-immutability.int-spec.ts` → `deleteProgressEventsOf (AC-4)` among
  them.
- **AC-7** int, T. The four steps in order on two pooled clients, each with `SET LOCAL
lock_timeout`, so a hang fails. The test reads `SHOW deadlock_timeout` and asserts only that it
  is below the `lock_timeout` set (so a real deadlock surfaces as `40P01`, not `55P03`); its exact
  value is not asserted (`app_user` cannot set it). Both commit, revision +≥2. Mid-transaction
  reads show the old value.

## Open points

1. EPIC-09 hand-off (D-05-20, D-05-10). A transaction that ALTERs a Workspace table after writing
   to it must first run `SET CONSTRAINTS ALL IMMEDIATE`, or it fails with "pending trigger
   events". A transaction writing several Workspaces' rows breaks the one-Workspace premise
   (Persistence → Why): account deletion of one Workspace keeps it; anything wider orders or
   splits its writes. Worth carrying into the ADR-011 amendment.
2. To promote at HUMAN_ACCEPTANCE (D-05-20 Owned by; context Drift):
   - **ADR-011 amendment.** The deferred bump trigger writes `app.workspaces`; every new
     `workspace_id` table gets the trigger in its own migration (AC-2 enforces it); the
     one-Workspace-per-transaction premise.
   - **Module map `workspaces` row.** The revision, the `presentation/` endpoint, the
     `workspaces → identity` contract edge.
   - **Pattern 06 line.** A non-refusing trigger in a migration (deferred constraint trigger, no
     `SET CONSTRAINTS … IMMEDIATE` under `src`).
   - **Pattern 03 line.** The `SET CONSTRAINTS ALL IMMEDIATE` step of the cleanup helper.
3. `GetWorkspaceRevision` exported from `contracts/` follows D-05-20; no module consumes it yet.
   If an unused-export lint appears, keep the re-export and record it.
4. `workspaces/presentation/` holds only `.gitkeep`; the plan removes it when the controller lands.
5. `revision` stays a `bigint` sent as a decimal string (Response DTO), not ADR-012's `integer`
   `number`; the owner may choose the latter at the gate (spec-review F7).

## Feedback addressed

Round: HUMAN_PLAN_APPROVAL comment of 2026-12-14T15:08:54Z on plan v1.

- **Remark 1** AC-6 now names four test-code edits: the two before, plus a
  `revisionOf: async () => '0'` stub in the `as WorkspaceRepository` fake of
  `register-account.int-spec.ts` and of `continue-with-google.int-spec.ts` (TS2352 otherwise).
  Design → Existing tests says why; Tests → AC-6 counts four.
- **Remark 2** Tests → AC-7: the test asserts only `deadlock_timeout` < the `lock_timeout` it
  sets, not a value of `1s`.
- **Remark 3** Tests → AC-5: M finds Migration 1's folder by the suffix
  `_add_workspaces_revision`, not by a fixed timestamp.
