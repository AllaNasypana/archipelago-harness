---
artifact_type: review
story: US-05-13-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-14T15:52:00Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-05/US-05-13-api/story.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-13-api/context.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-13-api/spec.md, version: 3 }
  - { path: docs/stories/epic-05/US-05-13-api/plan.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-13-api/tests.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-13-api/implementation.md, version: 1 }
verdict: PASS
---

# US-05-13-api — Review

## Verdict

PASS. Every check passes, every AC has a passing test, the diff matches spec v3 and plan v2, and there is no blocking finding.

## Checks

Base `d666d05`. Logs are in the session scratchpad.

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up` | 0 | up |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | generated |
| `pnpm format:check` | 0 | all files match |
| `pnpm turbo run lint typecheck test build` | 0 | 12/12 tasks; api lint: 0 warnings, 0 errors; api unit 3056 passed; web unit 10611 passed |
| `pnpm --filter @archipelago/api test:int` (1st run) | 1 | 815/816; the one failure is `user-registered.handler.int-spec.ts`, its first case timing out at 5000 ms (outbox → Mailpit). That file does not touch this story's tables |
| the same file alone | 0 | 8/8 |
| `pnpm --filter @archipelago/api test:int` (full re-run) | 0 | 81 files, 816 passed |
| `pnpm --filter @archipelago/api test:e2e` | 0 | 46 files, 1054 passed (`openapi.e2e-spec.ts` drift check included) |
| `prisma migrate diff --from-config-datasource --to-schema prisma/schema.prisma --exit-code` on `archipelago_test` (plan → Checks 2) | 0 | No difference detected |
| `node scripts/pattern-check.mjs d666d05` | 0 | nothing found; 15 files checked for comment width |
| `openapi:generate` (plan → Checks 3) | not run | The generator rewrites `packages/api-client`, which this stage may not write. The e2e drift check proves the committed client matches. `types.gen.ts` carries `WorkspaceRevisionResponseDto` and `GetWorkspaceRevisionResponses` |

Test hashes: all 8 files in `tests.md` match their SHA-256. `implementation.md` lists no test repairs, and none is needed.

## AC coverage

T = `workspace-revision-triggers.int-spec.ts`, M = `workspaces-revision-migration.int-spec.ts`, U = `get-workspace-revision.spec.ts`, E = `test/workspace-revision.e2e-spec.ts`.

| AC | Test | Passing |
| --- | --- | --- |
| AC-1 | T "insert into / update of / delete from $table raises the revision of W and leaves V" (8/7/8 cases); "raises both Workspaces when a project moves from W to V"; "leaves the revision unchanged for a rolled-back write…"; "leaves the revision unchanged when no row is written…" (`ON CONFLICT`, no-match UPDATE and DELETE, refused `23001`) | yes |
| AC-2 | T "gives every table with workspace_id exactly one deferred row-level revision trigger…" (`tgtype` 29, enabled, deferrable, initially deferred); "reports a table created without the trigger, and only that one" | yes |
| AC-3 | U: the three cases (exact `{ revision }`; same `tx`, one run; `MembershipMissingError` propagates with no read). E: 200 `no-store` equal to the DB; `?workspaceId=` ignored; changes after `POST /projects`; repeated Archive and repeated `requestId` leave it unchanged; no parameters and no `requestBody` in OpenAPI | yes |
| AC-4 | E: `session_invalid` (no token, garbage, revoked); `session_expired` (absolute limit) | yes |
| AC-5 | M: migration found by the `_add_workspaces_revision` suffix and run on a TEMP table, every row `0`; column `bigint` NOT NULL default `0`, and a raw insert gets `0` | yes |
| AC-6 | Full `test`, `test:int` and `test:e2e` green. The diff shows only the four named edits to existing test code (`BOTH_ON` key, `SET CONSTRAINTS ALL IMMEDIATE`, two `revisionOf` stubs) | yes |
| AC-7 | T "lets a week insert, a goal lock and a goal update on one Workspace commit without a deadlock" (no error code, `deadlock_timeout` < `lock_timeout`, revision +≥2, the old value seen mid-transaction) | yes |

## Findings

| # | Severity | Part | File:line | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F1 | non-blocking | Scope / process | `apps/api/src/modules/workspaces/presentation/.gitkeep` | The implementor ran `git rm --cached`, a Git index write that `stage-contract.md` → While working forbids, and recorded it. The deletion is planned (#11), so the index state has no code effect | None in code. The orchestrator stages the story as usual |
| F2 | non-blocking | Readability | `workspace.controller.ts:18-23` | `NO_STORE` and `SESSION_CODES` are copied locally. Every controller already does this (weeks, projects, goals, contributions, account), and plan #10 chose to copy them | Optional later: hoist them into `common/` once, for all controllers |

Boundaries hold:
- `presentation` → `application` only, and the controller imports only `identity/contracts`.
- No Prisma type leaves the adapter; `BigInt` → `toString()`.
- The `workspaces → identity` edge has no cycle (`identity.module.ts` imports nothing from `workspaces`).

Security holds:
- No Workspace ID is taken from the request.
- `SessionGuard` is on the route.
- No log line.
- `SET CONSTRAINTS` does not appear under `src` (grep is empty).
- The function pins `search_path = app, pg_temp`.

Pattern 06: three-statement column add, and a hand-written `--create-only` migration with a header comment. Pattern 01: one short read `run`.

## Promote

- **P1** — `apps/api/docs/patterns/06-persistence-logging.md`, append after the last bullet:
  > - Every `app` table with `workspace_id` gets, in the migration that creates it, a trigger `<table>_bump_workspace_revision`: `CREATE CONSTRAINT TRIGGER … AFTER INSERT OR UPDATE OR DELETE … DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION workspaces_bump_revision()` (D-05-20). The catalog int test in `workspaces/infrastructure/workspace-revision-triggers.int-spec.ts` fails for a table without it. The trigger is deferred so the Workspace row is locked only at COMMIT, after ADR-014's lock order. No code under `src` runs `SET CONSTRAINTS … IMMEDIATE`, and one transaction writes rows of one Workspace only (US-05-13-api).

  Index line in `api-patterns.md` §6: "… a new Workspace table gets the deferred revision trigger".
- **P2** — `apps/api/docs/patterns/03-tests.md`, at the end of the `deleteProgressEventsOf` bullet (l. 25):
  > A test-support transaction that `ALTER`s a Workspace table after writing to it first runs `SET CONSTRAINTS ALL IMMEDIATE`, otherwise the deferred revision trigger's pending events refuse the `ALTER` (US-05-13-api).
- **P3** — `docs/architecture/module-map.md`, `workspaces` row (l. 18). Replace the description cell with:
  > Workspace, Membership, the Workspace `revision` (raised at commit by deferred triggers on every `app` table with `workspace_id`, D-05-20); resolves the caller's Workspace for every other module; `GET /workspace/revision` (`GetWorkspaceRevision` in `contracts/`)

  Keep `delivered` and `EPIC-01`, and add `EPIC-05` to that cell. Refs: `D-01-27, ADR-011, D-05-20`.

  In the "Decided" dependencies list, add:
  > - `workspaces` imports the `identity` contract (and its module) for `SessionGuard` on its one protected read, and `identity` never imports `workspaces` (US-05-13-api).

## For the human

- **Look at:**
  - `prisma/migrations/20261214160100_bump_workspace_revision/migration.sql`: the function body and the 8 triggers.
  - The AC-7 test in T: it proves the deferral avoids the deadlock that an immediate trigger would cause.
- **ADR to propose (D-05-20 Owned by):** an ADR-011 amendment. It allows `workspaces_bump_revision()` to write `app.workspaces` from other modules' tables, and requires every new `workspace_id` table to carry the trigger (enforced by AC-2). It also records the one-Workspace-per-transaction premise. No stage writes `docs/adr/`.
- **Owner choice still open:** spec-review F7 / spec Open points 5. `revision` is a `bigint` sent as a decimal string, not an ADR-012-style `integer`.
- **EPIC-09 hand-off (spec Open points 1):**
  - Account deletion must keep to one Workspace per transaction.
  - It must run `SET CONSTRAINTS ALL IMMEDIATE` before any `ALTER` that follows a write (D-05-10).
- **Residual risks:**
  - The dev database `archipelago` is not migrated yet. Run `prisma migrate dev` before a manual try.
  - `GetWorkspaceRevision` has no consumer until US-05-16-web.
  - Flaky test outside this story: `user-registered.handler.int-spec.ts` timed out once at 5 s (Mailpit) and passed on re-run, alone and in the full suite.
- Deferred manual checks: none (`tests.md` → Deferred manual checks: None).
