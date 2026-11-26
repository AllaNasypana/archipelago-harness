---
artifact_type: review
story: US-02-03-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-11-26T20:16:10Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-02/US-02-03-api/story.md, version: 2 }
  - { path: docs/stories/epic-02/US-02-03-api/context.md, version: 1 }
  - { path: docs/stories/epic-02/US-02-03-api/spec.md, version: 1 }
  - { path: docs/stories/epic-02/US-02-03-api/plan.md, version: 1 }
  - { path: docs/stories/epic-02/US-02-03-api/tests.md, version: 1 }
  - { path: docs/stories/epic-02/US-02-03-api/implementation.md, version: 1 }
verdict: PASS
---

# US-02-03-api — Review

## Verdict

PASS. Every check is green, all six spec ACs have passing tests, and the diff follows the plan step by step. No blocking finding.

## Checks

| Command                                                                  | Exit | Result                                                                                         |
| ------------------------------------------------------------------------ | ---- | ---------------------------------------------------------------------------------------------- |
| `pnpm db:up`                                                             | 0    | PostgreSQL + Mailpit up                                                                        |
| `pnpm --filter @archipelago/api prisma:generate`                         | 0    | generated                                                                                      |
| `pnpm --filter @archipelago/web prisma:generate`                         | 0    | generated                                                                                      |
| `pnpm format:check`                                                      | 0    | all matched files use Prettier code style                                                      |
| `pnpm turbo run lint typecheck test build`                               | 0    | 12/12 tasks; api 78 files / 1418 tests, web 186 / 2833                                         |
| `@archipelago/api-client:typecheck` (in the turbo run)                   | 0    | ran (cache miss), clean                                                                        |
| `pnpm --filter @archipelago/api test:int`                                | 0    | 33 files, 337 passed                                                                           |
| `pnpm --filter @archipelago/api test:e2e`                                | 0    | 22 files, 386 passed (OpenAPI drift check included)                                            |
| `pnpm --filter @archipelago/api openapi:generate` re-run (plan → Checks) | 0    | SHA-256 of `openapi.json` and `src/generated/*` identical before/after; `git status` unchanged |

Test repairs: the SHA-256 of all 10 files in `tests.md` → Test file hashes matches the working tree. `implementation.md` → Test repairs says "None", which is consistent.

## AC coverage

| AC   | Test                                                                                                                                                                                                                                 | Passing |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------- |
| AC-1 | e2e `projects-get` "own Project" (exact D-02-10 body, archived, uppercase → lowercase `id`); unit `get-project.spec`; int `find-by-id` (Active, Archived, null description, uppercase); int `get-project`                            | yes     |
| AC-2 | e2e "no row" (v4, nil → body exactly `{code:'project_not_found'}`, `logs.entries()` empty); unit helper (no warn); unit + int `GetProject`; int `find-by-id` unknown → `null`                                                        | yes     |
| AC-3 | e2e "another Workspace's Project" (`403 {code:'forbidden'}`, one `warn` with exact fields, raw log free of both Workspace IDs, the name and the description); unit helper; int `GetProject` with two real Workspaces (ADR-011 Tests) | yes     |
| AC-4 | e2e "invalid ID" (3 vectors → `fieldErrors` exactly `{id:['is_uuid']}`); unit `project-id.param.dto.spec` (4 rejects, v4/v7/nil/uppercase accepted, extra key)                                                                       | yes     |
| AC-5 | e2e "no valid session": no token and a garbage token × valid and non-UUID ID → `401 session_invalid`, no `fieldErrors`. `session_expired` is covered by the existing `session-guard.e2e-spec.ts` (plan Decisions)                    | yes     |
| AC-6 | e2e `DELETE` → `404 route_not_found`, Project still readable; `openapi.e2e-spec` (`getProject`, 200/400/401/403/404 refs, `id` path param, bearer, no `delete` on any Project path, drift)                                           | yes     |

## Findings

| #   | Severity     | Part        | File:line                                                    | Finding                                                                                                                                                                                                         | Fix                                                                   |
| --- | ------------ | ----------- | ------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| F1  | non-blocking | Readability | `apps/api/src/modules/projects/application/get-project.ts:8` | The doc comment cites `FR-012`, which is Create. Per context.md → Sources, the read is bound by PRJ-AC-013/014/036 and NFR-002, not by an FR. That leaves the comment out of line with behavior (AGENTS.md §5). | Cite `PRJ-AC-013/014` instead, e.g. `PRJ-AC-013/014: one Project, …`. |

Checked with no finding:

- **Boundaries.** `projects` imports only `workspaces/contracts` and `identity/contracts`, and `workspaces` does not import `projects`. No Prisma type reaches the port or a DTO. `findById` uses `app` only. The read uses one short `UnitOfWork.run` (pattern 01).
- **Security.**
  - Authorization: the load ignores Workspace and archive state, and the shared check runs before anything is returned (ADR-011, NFR-002). The `403` body is `{code}` only. No Workspace ID is accepted from the request.
  - Logging: the warn carries only `userId`, `resourceType` and `resourceId`, under a constant message (ADR-007, pattern 06), and 4xx stay unlogged (pattern 07).
  - Validation and secrets: `IsUUID` keeps malformed input away from Prisma, and no secrets were added.
- **Contract.**
  - The generated client is regenerated (`GetProject*` types), not hand-edited.
  - OpenAPI matches spec → Endpoints and Errors.
  - No shared vectors are due (spec → Shared vectors).
- **Patterns.**
  - 07: domain errors are mapped in `presentation/`, the filter is unchanged, and the contract is committed with the client.
  - 08: `SessionGuard`, `@CurrentPrincipal()` and `CallerWorkspace.of` are used.
  - 03: unit tests are DB-free; int and e2e tests follow the file conventions and clean up with `cleanIdentity()`.
  - Topic 10 does not apply (this story adds no list).
- **Scope.**
  - All files are in `apps/api` and `packages/api-client`.
  - Test-support changes are limited to the planned `projects-test-module.ts` and the `findById` stubs in two fakes.
  - `found!.project` in `GetProject` is sound, because the helper throws on `null` and the spec fixes its return type as `void`.

## Promote

- **P1** — `apps/api/docs/patterns/06-persistence-logging.md`: append after the US-01-16-api bullet:

  > - Allowlisted log fields added by US-02-03-api: `resourceType`, a value from the closed, code-defined `WorkspaceResourceType` set (`project`, …); `resourceId`, the loaded row's entity ID (ADR-005).

- **P2** — `apps/api/docs/patterns/08-authentication.md`: append after the last bullet (the `CallerWorkspace` one):

  > - A Workspace resource by ID is loaded by ID only (no Workspace or archive filter), then passed to `assertWorkspaceResource({ resourceType, resource: { id, ownerWorkspaceId } | null, caller })` from `workspaces/contracts`, also inside a write's transaction before it changes anything. No row → `WorkspaceResourceNotFoundError` → `404 <resource>_not_found`. Another Workspace → one `warn` `workspace resource access refused` from the helper, then `WorkspaceAccessDeniedError` → `403 forbidden`, mapped with `ApiErrorException` in the module's `presentation/`. A new resource type adds its member to `WorkspaceResourceType` (ADR-011, US-02-03-api).

- **P3** — `apps/api/docs/api-patterns.md`:
  - §4: add `Workspace scoping ([ADR-011](../../../docs/adr/ADR-011-workspace-scoping.md), §8)` to the "Decided:" sentence.
  - §4: delete the `Workspace scoping` row from the "not implemented yet" table.
  - Index row 8, "In one line": becomes `` `SessionGuard` + `@CurrentPrincipal()` from the `identity` contracts; Workspace via `CallerWorkspace`, resource by ID via `assertWorkspaceResource` ``.
  - Index row 8, "Read it when the story…": becomes `adds a protected endpoint or reads/writes a Workspace resource by ID`.

## For the human

- **Before accepting:** nothing. `tests.md` has no manual check.
- **Look at:**
  - `workspaces/application/workspace-resource-access.ts`: the project-wide ADR-011 helper. Every later module reuses it.
  - The `403`/`404` mapping in `ProjectsController.get`.
- **Residual risks:**
  - A `403` confirms that an ID exists. ADR-011 accepts this exposure, and switching to `404` would be a one-place change in the helper.
  - The `WorkspaceResourceType` union grows inside `workspaces` as modules add resources. These are string literals, not imports of other modules.
- **Follow-ups:** US-02-04/05-api must use the same helper inside their write transactions and add the ADR-011 "mutate as another Workspace → `403`" tests. F1 can be fixed in any later story that touches `get-project.ts`.
