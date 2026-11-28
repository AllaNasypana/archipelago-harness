---
artifact_type: context
story: US-02-05-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-11-27T19:35:48Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-02/US-02-05-api/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: 9092b42b4d98 }
  - { path: apps/api/AGENTS.md, commit: 876a4643c716 }
  - { path: apps/api/docs/api-patterns.md, commit: 456721ceca7e }
  - { path: apps/api/docs/patterns/01-unit-of-work.md, commit: 456721ceca7e }
  - { path: apps/api/docs/patterns/03-tests.md, commit: 876a4643c716 }
  - { path: apps/api/docs/patterns/07-http-errors.md, commit: 17d13e09a788 }
  - { path: apps/api/docs/patterns/08-authentication.md, commit: e29255cee646 }
  - { path: docs/architecture/module-map.md, commit: f0b42627d429 }
---

# US-02-05-api — Context

## Story in one line

Two payload-free state transitions of the existing `projects` module — Archive (Active →
Archived) and Restore (Archived → Active) — each a conditional write on `archived_at` that bumps
`version`, answers `200` with the D-02-10 Project shape, is a no-op success when the target state
is already reached (ADR-016 §4), follows the ADR-011 load-then-check (`404` / `403`), and changes
nothing but the Project's own row; the Goal, Contribution, Progress and Weekly Focus effects are
deferred to later epics (D-02-02…04).

## Sources

### docs/product/archipelago-business-requirements.md

#### FR-015

> - **Acceptance criteria:** Archive requires confirmation explaining effects; Cancel changes nothing; restore is immediate with a toast; Goals keep their own states.

#### BR-009

> - **Rule:** Active ⇄ Archived; no Delete. Archived Project is read-only; blocks new Goals, new/edited/deleted Contributions and Progress updates for its Goals; does not change Goal status/flags or Weekly Focus; restore is immediate and does not restore archived Goals.

#### BR-007 — archived names

> - **Rule (cont.):** Names of archived Projects stay reserved.

#### NFR-002

> - **Requirement:** Every read and write is authorized server-side against the user's Workspace; guessing IDs grants nothing; UI visibility is not authorization.

#### NFR-003

> - **Requirement:** Name uniqueness, progress updates, plan versions, reflection drafts and finalization are safe under concurrent requests; stale writes are rejected, never silently overwritten; finalized history cannot be modified by a race.

> - **Requirement (cont., D30):** Repeating an action after an unclear failure never applies it twice: a repeated save creates no duplicate Contribution, and repeating Archive, Restore, Complete, Reopen or Finalize on an item already in that state succeeds without any further effect. The application never repeats a change on its own; the user sees the current state and decides.

#### D10

> - **Decision:** D10 — Uniqueness of Project names (per Workspace) and Goal names (per Project) includes archived items. Affects BR-007, BR-008.

#### D30

> - **Decision:** D30 — No duplicate Contribution on a repeated save; a repeated Archive / Restore / Complete / Reopen / Finalize succeeds without further effect; no automatic repeat of a change. Mechanism: ADR-016. Affects NFR-003, BR-029, EPIC-02…EPIC-08.

### docs/epics/EPIC-02_Projects_Management.md

#### Out of scope — Goal states

> - Automatically changing Goal states on Project archive/restore.

#### PRJ-BR-006

> | PRJ-BR-006 | The MVP allows Archive and Restore, but not Delete. |

#### PRJ-BR-009

> | PRJ-BR-009 | Project Name is unique within a Workspace, ignoring case and surrounding whitespace; names of Archived Projects remain reserved (D10). Repeated inner spaces are stored as one; names that differ only by case, Unicode composition or apostrophe variant (`'`, `’`, `ʼ`) are duplicates (BRD D29, ADR-015). |

#### PRJ-BR-013

> | PRJ-BR-013 | Archiving a Project preserves each Goal's own status and archive state. |

#### PRJ-BR-015

> | PRJ-BR-015 | Archived Projects are read-only; restore before editing. |

#### PRJ-BR-018

> | PRJ-BR-018 | Restoring a Project makes it Active, preserves each Goal's own state, and does not automatically modify Weekly Focus. |

#### PRJ-BR-020

> | PRJ-BR-020 | Archiving/restoring does not delete Contributions, Progress Events or historical/finalized Weekly Reflections. |

#### §3 Lifecycle and operation matrix

> Project lifecycle: **Active ⇄ Archived**. No Delete transition in the MVP.

> | Edit Name / Description / Priority | Allowed | Blocked until Restore |

> | Archive | Allowed with confirmation | Not applicable |

> | Restore | Not applicable | Allowed immediately |

> An archived parent does not overwrite a child's own status. After restoration, an individually archived Goal remains archived. Operations also remain subject to Goal status and weekly finalization rules.

#### PRJ-AC-022

> - **PRJ-AC-022:** Archive is available only for Active Projects.

#### PRJ-AC-025

> - **PRJ-AC-025:** Archiving preserves Goal statuses and each Goal's own archive flag.

#### PRJ-AC-028

> - **PRJ-AC-028:** Archive does not delete or rewrite Contributions, Progress Events, saved Weekly Plans or finalized Reflections.

#### PRJ-AC-030

> - **PRJ-AC-030:** Restore is available for Archived Projects and requires no confirmation dialog.

#### PRJ-AC-031

> - **PRJ-AC-031:** Restore changes the Project to Active and shows a success notification.

#### PRJ-AC-032

> - **PRJ-AC-032:** Restore does not change individual Goal states or automatically change Weekly Focus.

#### PRJ-AC-033

> - **PRJ-AC-033:** After Restore, editing and Goal operations are available only insofar as their own business rules permit.

#### PRJ-AC-034

> - **PRJ-AC-034:** Restore does not rewrite finalized historical records.

#### PRJ-AC-035

> - **PRJ-AC-035:** All Project operations require a valid authenticated session.

#### PRJ-AC-036

> - **PRJ-AC-036:** NestJS verifies Workspace authorization and ownership/membership on every relevant operation; guessing an ID does not grant access.

#### PRJ-AC-041

> - **PRJ-AC-041:** Changes to current Project state do not retroactively modify finalized weeks or stored plan versions.

#### §8 Proposed API capabilities — Archive, Restore

> | Archive Project | `POST /api/v1/projects/:id/archive` | Active → Archived |

> | Restore Project | `POST /api/v1/projects/:id/restore` | Archived → Active |

> These paths are **proposals**, not approved implementation contracts. The public Next.js routes in Section 4 are approved. NestJS authorization must not trust client-provided Workspace IDs without server-side verification.

#### §8 Persistence — races

> - Apply optimistic or transactional safeguards to prevent stale edit/archive races.

#### §9 Atomic transitions

> - Ensure state transitions are atomic; do not partially modify Project/Goal state during Archive/Restore.

#### §11 QA rows

> | Archive `Health`, then create `Health` | Rejected: archived names stay reserved |

> | Access another Workspace's Project ID | Denied |

#### §13 Open implementation decisions 3, 4, 7

> 3. Exact NestJS REST endpoints, request/response DTOs, pagination and filter parameter names.

> 4. ~~Error codes, optimistic concurrency handling and idempotency policy for mutations~~ — resolved: ADR-008, ADR-012, ADR-016. A repeated Archive or Restore of a Project already in that state succeeds without change (BRD D30).

> 7. Specific handling of archive operations racing with in-flight Contribution/Progress requests.

### docs/adr/ADR-008-api-error-format.md

#### Decision — status → code

> - **Status → typical code:** `400 validation_failed` (with `fieldErrors`), `401` for
>   authentication failures (`invalid_credentials`, `session_invalid`), `403 forbidden`,
>   `404 <resource>_not_found`, `409` for conflicts (`email_already_registered`), `422` for a
>   business rule refusing a valid request, `429 rate_limited`, `500 internal_error`.

### docs/adr/ADR-011-workspace-scoping.md

#### Decision — single resource by ID

> - **A single resource by ID** is loaded by ID, then checked:
>   1. no row → `404 <resource>_not_found`;
>   2. a row of another Workspace → `403 forbidden`, with no detail about the resource;
>   3. otherwise the use case continues.
>      The check is one shared application helper used by every module's use cases, so the order and
>      the codes cannot differ between modules. A write uses the same load-then-check inside its
>      transaction before it changes anything.

#### Decision — logging

> - **Logging.** A `403` from this rule is logged once at `warn` with `userId` and the resource
>   type and ID (ADR-007); it is a signal of a bug or of probing.

#### Decision — tests

> - **Tests.** Every module has an integration or e2e test that reads and mutates each of its
>   resources as a user of another Workspace and expects `403`, and lists them and expects an empty
>   result.

### docs/adr/ADR-012-optimistic-concurrency.md

#### Decision — read

> - **Read.** Every response DTO of such a resource includes `version`.

#### Decision — state transitions without a payload

> - **State transitions without a payload** (archive, restore, complete, reopen) do not take
>   `version`. Their conditional write checks the state they start from (`WHERE … AND archived_at IS NULL`)
>   and increments `version`. A transition whose target state is already reached is a
>   success with the current resource and no change; one that is not allowed from the current state
>   is a `409` with the resource's own code, named in that story's spec (ADR-016 §4; amended
>   2026-11-25).

### docs/adr/ADR-016-idempotent-mutations.md

#### §4 State transitions — the target state

> - A transition whose target state is already reached is a **success**: `200` with the current
>   resource, no change, no `version` increment, no outbox event or other side effect. This holds
>   for Archive, Restore, Complete, Reopen and **Finalize** (EPIC-08 D23, WR-AC-30).
> - A transition that is not allowed from the current state (Complete an archived Goal, a mutation
>   in a finalized week) stays a `409` with the resource's own code.
> - The adapter still writes conditionally (`WHERE … AND archived_at IS NULL`); zero rows leads to a
>   re-read that decides between the two cases above.

#### §6 No automatic retry

> - Neither the BFF nor a mutation hook repeats a mutation on its own. Queries (`GET`) are not
>   affected.

### docs/adr/ADR-015-unique-name-comparison.md

#### Database — archived rows

> - `projects.name_key` with a unique index on `(workspace_id, name_key)`;
>   `goals.name_key` with a unique index on `(project_id, name_key)`. The index covers archived rows
>   (D10). The key column is written by the application in the same statement as the name.

### docs/adr/ADR-006-date-time-handling.md

#### Decision — "now"

> - **"Now"** comes from an injectable `Clock` port (`now(): Date`) in `src/common/`; domain and
>   application code never call `new Date()` / `Date.now()` directly, so tests control time. The
>   first story that needs it adds it.

> - **Database "now"**: a column default `now()` is allowed for audit timestamps (`created_at`,
>   `updated_at`); rule decisions (expiry, eligibility) use the `Clock`.

### docs/stories/epic-02/decisions.md

#### D-02-02

> - **Decision:** EPIC-02 delivers the Project's archived state and refuses edits of an Archived
>   Project (US-02-04-api). The restrictions that act on other data — no new Goal, no Goal
>   edit/complete/reopen/restore, no new/edited/deleted Contribution, no Progress change while the
>   parent Project is Archived (PRJ-BR-014, PRJ-AC-026, PRJ-AC-033 Goal part, PRJ-AC-037 Goal part,
>   BR-009, BR-011, C10), and the proof that Archive/Restore keep each Goal's own status and
>   archive flag (PRJ-AC-025, PRJ-AC-032) — are delivered by the epics that own that data. They
>   read the Project's state through the `projects` contract (ADR-011 references); the first
>   EPIC-03 story adds that contract method. EPIC-02 publishes none (no consumer yet). Epic §13.7
>   (archive racing an in-flight Contribution/Progress request) is settled in the EPIC-04 and
>   EPIC-05 specifications.

#### D-02-03

> - **Decision:** In EPIC-02, Archive, Restore and Edit change only the Project's own record. The
>   Weekly Focus behavior — Goals of an Archived Project stay in the current Weekly Focus marked
>   Archived with a warning, Restore rebuilds nothing, a Priority change updates current
>   recommendations but never a saved plan version (PRJ-BR-017, PRJ-BR-019, PRJ-AC-021,
>   PRJ-AC-027, epic §7 EPIC-06, §13.5) — is delivered and tested by EPIC-06.

#### D-02-04

> - **Decision:** EPIC-02 tests that Archive, Restore and Edit change only the Project's own record.
>   The cross-epic tests the epic's Definition of Done asks for — Project operations never delete or
>   rewrite Contributions, Progress Events, saved Weekly Plan versions or finalized Reflections
>   (PRJ-BR-020, PRJ-AC-028, PRJ-AC-034, PRJ-AC-041) — are written by the epics that own that data,
>   once it exists.

#### D-02-10

> - **Decision:** A Project in an API response is `{ id, name (stored form), description: string | null, priority: "P1"|"P2"|"P3", status: "active"|"archived" (derived from archived_at), version, createdAt }`; `name_key` is never returned. Create answers `201` with it (no `Location` header); a duplicate is `409 project_name_taken` with `fieldErrors.name`. The read, edit, archive and restore endpoints return the same shape.

#### D-02-16

> - **Decision:** The shared helper lives in `workspaces/contracts/`, next to `CallerWorkspace`. It
>   takes the loaded owner `workspaceId` (or `null` when no row exists) and the caller's Workspace,
>   and throws a not-found error carrying the resource type or a forbidden error, both exported from
>   `workspaces/contracts`. Each module's presentation maps them to `404 <resource>_not_found` and
>   `403 forbidden` with `ApiErrorException`; the error filter stays module-free. Not in
>   `src/common/`. The helper itself writes the one `warn` on a refused access: message
>   `workspace resource access refused`, fields `userId`, `resourceType`, `resourceId`; never a
>   Workspace ID, a name or a description; `404` is not logged.

## Existing code

| What                                                                                                                                                                                 | Where                                                                                        | Use                                                                                     |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| `ProjectRepository` port (`create`, `list`, `findById`, `update`), `ProjectView`                                                                                                     | `apps/api/src/modules/projects/application/project-repository.ts`                            | add the two transition methods here; `findById` loads by ID only, owner beside the view |
| `PrismaProjectRepository.update` — `updateMany({ where: { id, version, archivedAt: null } … version: { increment: 1 } })`, `count === 0` → `null`, then `findUniqueOrThrow`          | `apps/api/src/modules/projects/infrastructure/prisma-project-repository.ts`                  | the conditional-write shape to mirror (filter on `archivedAt` instead of `version`)     |
| `toProjectView` (status derived from `archivedAt`)                                                                                                                                   | `apps/api/src/modules/projects/infrastructure/prisma-project-row.ts`                         | reuse for the response                                                                  |
| `UpdateProject` — `UnitOfWork.run` → `CallerWorkspace.of` → `findById` → `assertWorkspaceResource` → conditional write → re-read on `null` (D-02-17)                                 | `apps/api/src/modules/projects/application/update-project.ts`                                | the use-case shape to follow                                                            |
| `GetProject`                                                                                                                                                                         | `apps/api/src/modules/projects/application/get-project.ts`                                   | same load-then-check                                                                    |
| `ProjectsController` (`@UseGuards(SessionGuard)`, `@CurrentPrincipal()`, `ProjectIdParamDto`, `404 project_not_found` / `403 forbidden` mapping, OpenAPI decorators, `operationId`s) | `apps/api/src/modules/projects/presentation/projects.controller.ts`                          | add the two routes; same error mapping                                                  |
| `ProjectResponseDto.from(view)` (D-02-10 shape)                                                                                                                                      | `apps/api/src/modules/projects/presentation/project.response.dto.ts`                         | response of both routes                                                                 |
| `ProjectIdParamDto` (`@IsUUID`) — malformed ID → `400 validation_failed`                                                                                                             | `apps/api/src/modules/projects/presentation/project-id.param.dto.ts`                         | reuse                                                                                   |
| `ProjectsModule` providers via `provide(UseCase, [UnitOfWork, CallerWorkspace, ProjectRepository])`                                                                                  | `apps/api/src/modules/projects/projects.module.ts`                                           | register the new use cases (plus `Clock` if Q2 says so)                                 |
| `assertWorkspaceResource`, `WorkspaceResourceNotFoundError`, `WorkspaceAccessDeniedError`, `CallerWorkspace`                                                                         | `apps/api/src/modules/workspaces/contracts/index.ts`                                         | reuse; resource type `project` already exists                                           |
| `Clock` / `SystemClock`                                                                                                                                                              | `apps/api/src/common/clock.ts`                                                               | not injected in `projects` yet; identity, outbox and registration use it                |
| `ProjectArchivedError`, `ProjectStaleWriteError`, `ProjectNameTakenError`                                                                                                            | `apps/api/src/modules/projects/domain/errors.ts`                                             | edit errors; no new error expected (R1)                                                 |
| Prisma `Project` model: `archivedAt` (`archived_at timestamptz(3)` nullable), `version Int @default(1)`, `updatedAt @updatedAt`, unique `(workspaceId, nameKey)`                     | `apps/api/prisma/schema.prisma`, migration `20261126132636_add_projects`                     | no schema change needed                                                                 |
| Test helpers: `createUserWithWorkspace`, `insertProject({ archived })`, `projectRowOf` (raw row snapshot), `projectRowsOf`, `compileProjectsTestModule`                              | `apps/api/test/support/project-fixtures.ts`, `apps/api/test/support/projects-test-module.ts` | seed Active/Archived rows; assert "nothing else changed"                                |
| e2e patterns per endpoint: `projects-get`, `projects-update`, `projects-create`                                                                                                      | `apps/api/test/*.e2e-spec.ts`                                                                | 401 / 403 / 404 / 400 cases, OpenAPI description test                                   |
| OpenAPI drift test and generation (`openapi:generate` → `packages/api-client`)                                                                                                       | `apps/api/test/openapi.e2e-spec.ts`, api-patterns §7                                         | the two new operations change the contract; regenerate and commit both                  |

## Answered by the repository

| #   | Question                                                                          | Answer                                                                                                                                                                                                                                                                                                                    | Source                                                 |
| --- | --------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| R1  | Is there a "not allowed from the current state" `409` for Archive or Restore?     | No. A Project has two states, so each transition starts from the other one or is already at its target. A zero-row conditional write, re-read in the same `tx`, means the target is reached → `200` with the current Project. No new error code.                                                                          | epic §3 matrix ("Not applicable"), ADR-016 §4, ADR-012 |
| R2  | PRJ-AC-022 / -030 say "available only for Active / Archived". Does a repeat fail? | No. A repeat on a Project already in the target state is `200` with no change and no `version` increment. The epic already agrees, so this is not drift.                                                                                                                                                                  | NFR-003 D30, epic §13.4, ADR-016 §4                    |
| R3  | Request body or `version`?                                                        | No `version`. The transition does not take a payload.                                                                                                                                                                                                                                                                     | ADR-012 state transitions, story Notes                 |
| R4  | Response shape                                                                    | The D-02-10 Project, the same as the read and edit endpoints, via `ProjectResponseDto`.                                                                                                                                                                                                                                   | D-02-10                                                |
| R5  | Authorization order                                                               | Session guard (`401 session_invalid` / `session_expired`), then `ProjectIdParamDto` (`400`), then in the UoW `CallerWorkspace.of` → `findById` → `assertWorkspaceResource` (`404 project_not_found` / `403 forbidden`, the helper logs the one `warn`), then the write.                                                   | ADR-011, D-02-16, patterns §8                          |
| R6  | What does Restore write?                                                          | `archived_at = NULL`, `version + 1`. The status is derived from `archived_at`. Archive sets `archived_at` and `version + 1`. `updated_at` moves through `@updatedAt`; it is part of the Project's own record.                                                                                                             | D-02-10, schema                                        |
| R7  | "Editable again" after Restore (AC-2)                                             | The existing PATCH filters `archivedAt: null` and needs the current `version`, so a PATCH with the restored `version` succeeds. Prove it with a test; no code change.                                                                                                                                                     | `update-project.ts`, D-02-17                           |
| R8  | Archive racing an Edit                                                            | Archive bumps `version`. A PATCH with the old `version` matches no row, and the re-read returns `409 project_archived`, which wins over `stale_write`. That code already exists.                                                                                                                                          | D-02-17, patterns §1                                   |
| R9  | Archived name reserved (AC-4)                                                     | The unique index `(workspace_id, name_key)` already covers archived rows. The rename-to-archived-name case is already tested with a raw-seeded archived row (`projects-update.e2e-spec.ts`); create against an archived name is not tested. AC-4 is a regression test through the new Archive endpoint, with no new code. | ADR-015 Database, D10                                  |
| R10 | Publish a `projects` contract (e.g. "is Project active") now?                     | No. `contracts/` stays `.gitkeep`; the first EPIC-03 story adds it.                                                                                                                                                                                                                                                       | D-02-02                                                |
| R11 | Goals, Contributions, Weekly Focus, finalized history                             | Out of this story. Its own test is that only the Project's row changes (a `projectRowOf` snapshot of other rows, or of the same row on a repeat).                                                                                                                                                                         | D-02-02, D-02-03, D-02-04                              |
| R12 | Schema or migration change?                                                       | None: `archived_at` and `version` exist.                                                                                                                                                                                                                                                                                  | `schema.prisma`, `add_projects` migration              |
| R13 | Atomicity                                                                         | One `UnitOfWork.run` per transition; one row changes. No outbox, no side effect.                                                                                                                                                                                                                                          | epic §9, patterns §1, ADR-016 §4                       |
| R14 | Another-Workspace test                                                            | Archive and Restore as a user of another Workspace → `403`, with the row unchanged.                                                                                                                                                                                                                                       | ADR-011 Tests                                          |

## Questions for the human

### Q1 [response] — Endpoints and the status of a first transition — non-blocking

- **Question:** Epic §8 only proposes `POST /api/v1/projects/:id/archive` and `/restore` (§13.3
  leaves endpoints open). ADR-016 §4 sets `200` for a repeat but says nothing about the first
  successful transition. Should both endpoints use these paths and answer `200` with the Project
  for the first call and for a repeat?
- **Why it matters:** It fixes the OpenAPI operations and the generated client that US-02-05-web
  consumes, and the status code every test asserts. NestJS answers `201` for `POST` by default,
  so `200` needs `@HttpCode(200)`.
- **Recommended:**
  - `POST /api/v1/projects/:id/archive` and `POST /api/v1/projects/:id/restore`.
  - `operationId` `archiveProject` / `restoreProject`.
  - No request body DTO; a body that is sent is ignored.
  - `200` with the D-02-10 Project on the first call and on a repeat. The client treats both
    alike, and nothing is created, so `201` does not fit.

### Q2 [data] — Where `archived_at` gets its time — non-blocking

- **Question:** Archive sets `archived_at` to "now". ADR-006 lets a column default `now()` serve
  audit timestamps, while rule decisions use the `Clock` port. `archived_at` is a state marker:
  no rule reads its value, the API never returns it, and BR-014 D23 keeps no Project archive
  history. Should the use case take the instant from `Clock`, or should the SQL write `now()`?
- **Why it matters:** It decides whether `ProjectsModule` and the two use cases get `Clock`
  injected, and whether tests can assert an exact `archived_at`.
- **Recommended:** Inject `Clock` (`SystemClock` in production, `FakeClock` in tests). ADR-006
  says application code takes "now" from `Clock`, and the identity and registration use cases
  already do so; it also lets the int test assert the stored instant.

### Q3 [concurrency] — Zero rows, then the re-read finds the start state — non-blocking

- **Question:** Under `READ COMMITTED`, take an Archive whose conditional write matches zero rows
  because a concurrent Archive committed first. Before the re-read, a concurrent Restore
  commits. The re-read then shows Active, which is neither the target nor a refused state.
  What does the caller get?
- **Why it matters:** The spec and the unit test of the use case need a defined branch.
  ADR-016 §4 names only two outcomes.
- **Recommended:** `200` with the re-read Project as it is now. Our Archive is ordered before the
  concurrent Restore: it found the target already reached. The user sees the current state and
  decides (NFR-003 D30). There is no retry (ADR-016 §6) and no new code. A unit test with a fake
  repository covers the branch; an int test is not required.

## Needs an ADR

None. ADR-008, ADR-011, ADR-012, ADR-015 and ADR-016 cover every convention this story uses.

## Drift

None. PRJ-AC-022 and PRJ-AC-030 ("available only for…") are read together with NFR-003 D30 and
epic §13.4, which make a repeat a success (R2). The epic's §8 "optimistic or transactional
safeguards" for archive races is met by the ADR-012 conditional write on the starting state,
not by a `version`.
