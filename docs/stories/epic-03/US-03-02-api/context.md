---
artifact_type: context
story: US-03-02-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-03T11:00:47Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-03/US-03-02-api/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: apps/api/AGENTS.md, commit: 6713c3d23d6b }
  - { path: apps/api/docs/api-patterns.md, commit: 6713c3d23d6b }
  - { path: apps/api/docs/patterns/01-unit-of-work.md, commit: f7a2f45b7440 }
  - { path: apps/api/docs/patterns/03-tests.md, commit: 876a4643c716 }
  - { path: apps/api/docs/patterns/07-http-errors.md, commit: 17d13e09a788 }
  - { path: apps/api/docs/patterns/08-authentication.md, commit: b3a60a5069d8 }
  - { path: docs/architecture/module-map.md, commit: b3a60a5069d8 }
---

# US-03-02-api — Context

## Story in one line

A protected `GET` of one Goal by ID in the `goals` module: the Goal in the D-03-15 shape plus its
Project's ID, name and archive state (read through the `projects` contract, never its tables),
for every Goal state (Active, Completed, Archived, under an Archived Project), with the ADR-011
`404` / `403` order, a `400` for a malformed ID, and no delete operation anywhere in the API.

## Sources

### docs/product/archipelago-business-requirements.md

#### BR-010

> - **Rule:** Status (Active/Completed) and Archived are independent. **Mark as Completed** only for an Active, non-archived Goal at 100% with confirmation; reaching 100% never completes automatically. Completed locks progress and blocks new Contributions until **Reopen**, which keeps progress and creates no Progress Event. Completed Goals may still have metadata edited.

#### BR-011

> - **Rule:** A Goal under an archived Project cannot be edited, completed, reopened, restored, progressed or receive Contributions. If both are archived: Restore Project, then Restore Goal.

#### Glossary — Status (Goal), Archived

> | Status (Goal) | Active or Completed | Archived (separate flag) | S3 §2.1 |

> | Archived | Independent flag on Project or Goal; hides from active views, makes the entity read-only | Completed; Deleted | S2; S3 |

#### NFR-002

> - **Requirement:** Every read and write is authorized server-side against the user's Workspace; guessing IDs grants nothing; UI visibility is not authorization.

#### §3.2 Out of scope — delete

> - Deleting Projects or Goals; moving a Goal between Projects; moving a Contribution to another Goal — S2 §1; S3 §1.2; S4 §1.

### docs/epics/EPIC-03_Goals_Management.md

#### §1.2 Out of scope — delete

> - Deleting Goals: not supported in MVP.

#### §2.1 Goal Fields — rows the answer carries

> | ID | Stable unique identifier. |

> | Project | Required on creation; cannot change after creation. Must be an eligible Active Project. |

> | Description | Optional; maximum 1,000 characters. |

> | Deadline | Optional calendar date; past, present and future dates allowed. |

> | Status | `Active` or `Completed`. |

> | Archived | Independent archive flag, separate from status. |

> | Progress | Percentage 0–100; initially 0%. |

#### §2.2 items 3–4 — 100% stays Active

> 3. Progress reaching 100% does **not** automatically set status to `Completed`.
> 4. An Active Goal may remain at 100% indefinitely if completion is not confirmed.

#### §2.3 item 1 — archive independent of status

> 1. Either an Active or Completed Goal may be archived; archive state is independent of completion status.

#### §2.3 item 12 — no delete

> 12. Delete Goal is not offered in the UI or public MVP API.

#### §2.4 — archived parent

> - An archived parent Project prevents editing Goal metadata, adding Contributions, updating progress, completing, reopening or restoring the Goal while the parent remains archived. The child's own status and archive flag are unchanged.

#### §3 — Goal Details route and IDs

> | Goal Details | `/goals/[id]` | Active, Completed, Archived and parent-archived states; the state after Restore and Reopen. |

> `123` and `[id]` are illustrative: real IDs are UUIDs (ADR-005), so `projectId` is validated as a UUID.

#### §6 — design states the read serves

> | 16 | Goal Details | `/goals/[id]` | Parent Project archived, restricted operations, Restore Project first. |

> 6. Distinguish Goal Archived (Restore Goal) from parent Project Archived (Restore Project first).

#### GOAL-AC-22

> - **GOAL-AC-22:** Progress reaching 100% does not automatically complete the Goal.

#### GOAL-AC-37

> - **GOAL-AC-37:** Delete Goal is absent from the MVP UI and public API.

#### GOAL-AC-39

> - **GOAL-AC-39:** Every read and mutation is authorized for the correct Workspace; cross-Workspace access is rejected.

#### §7 — conventions

> Workspace scoping, `version` and the list envelope follow ADR-011, ADR-012 and ADR-013.

#### §7 — module boundary

> The Goals module therefore keeps the time of every Complete, Reopen, Archive and Restore transition and answers that question through its `contracts/`; other modules never read Goal tables.

### docs/epics/EPIC-02_Projects_Management.md

#### PRJ-AC-025

> - **PRJ-AC-025:** Archiving preserves Goal statuses and each Goal's own archive flag.

### docs/adr/ADR-005-id-strategy.md

#### Decision — wire format

> - On the wire and in logs an ID is the canonical lowercase hyphenated string. Clients treat it as opaque; no ordering or time semantics are promised.

#### Consequences — ID parameters

> - Request DTOs that take an ID validate it as a UUID (`class-validator` `IsUUID`).

### docs/adr/ADR-006-date-time-handling.md

#### Decision — instants

> - **Instants** (a moment: created, expires, next attempt): PostgreSQL `timestamptz` (`@db.Timestamptz(3)` in Prisma), JavaScript `Date` in code, ISO 8601 UTC with milliseconds and `Z` on the wire (`2026-11-12T16:19:01.000Z`). All arithmetic and comparisons are in UTC.

#### Decision — calendar dates

> - **Calendar dates** (a day, e.g. a week's local Monday): PostgreSQL `date`, a `YYYY-MM-DD` string in code and on the wire, never a `Date`. When the day depends on a timezone, the IANA timezone name (e.g. `Europe/Kyiv`) is stored next to it.

### docs/adr/ADR-008-api-error-format.md

#### Decision — status → code

> - **Status → typical code:** `400 validation_failed` (with `fieldErrors`), `401` for authentication failures (`invalid_credentials`, `session_invalid`), `403 forbidden`, `404 <resource>_not_found`, `409` for conflicts (`email_already_registered`), `422` for a business rule refusing a valid request, `429 rate_limited`, `500 internal_error`.

#### Decision — OpenAPI

> - **OpenAPI:** one `ApiError` schema, referenced by every endpoint's error responses with the codes it can return.

### docs/adr/ADR-011-workspace-scoping.md

#### Decision — resolution

> - **Resolution.** The `workspaces` module publishes one application contract that returns the caller's Workspace for a `userId` inside the caller's transaction. A use case takes `principal.userId` (`@CurrentPrincipal()`, api-patterns §8), resolves the Workspace through that contract, and passes `workspaceId` on. No endpoint accepts a Workspace ID from the URL, query or body.

#### Decision — a single resource by ID

> - **A single resource by ID** is loaded by ID, then checked:
>   1. no row → `404 <resource>_not_found`;
>   2. a row of another Workspace → `403 forbidden`, with no detail about the resource;
>   3. otherwise the use case continues.
>      The check is one shared application helper used by every module's use cases, so the order and the codes cannot differ between modules. A write uses the same load-then-check inside its transaction before it changes anything.

#### Decision — logging

> - **Logging.** A `403` from this rule is logged once at `warn` with `userId` and the resource type and ID (ADR-007); it is a signal of a bug or of probing.

#### Decision — tests

> - **Tests.** Every module has an integration or e2e test that reads and mutates each of its resources as a user of another Workspace and expects `403`, and lists them and expects an empty result.

### docs/adr/ADR-012-optimistic-concurrency.md

#### Decision — column

> - **Column.** A resource the user edits and that an epic protects against stale writes has `version integer NOT NULL DEFAULT 1`. In MVP: Project, Goal, the Weekly Plan of a week, the Reflection draft of a week. A Goal has one `version` for its metadata, status, archive flag and progress.

#### Decision — read

> - **Read.** Every response DTO of such a resource includes `version`.

### docs/stories/epic-03/decisions.md

#### D-03-15 — Goal response shape

> - **Decision:** A Goal in an API response is `{ id, projectId, name (stored form), description: string | null, priority: "P1"|"P2"|"P3", status: "active"|"completed", archived: boolean, progress: integer 0–100, deadline: "YYYY-MM-DD" | null, version, createdAt }`. `status` and `archived` are separate fields (epic §2.1); `name_key` is never returned; the shape carries no Project name or Project state, and a read story adds what its screen needs. Create answers `201` with it and no `Location` header (D-02-10 precedent).

#### D-03-03 — Overdue is a later story

> This epic slices the first part of `weeks` (US-03-11-api): the timezone history per Workspace, its first entry at registration, the backfill for existing Workspaces from the account timezone, and the "today" contract; then Overdue (US-03-12-api, US-03-12-web).

#### D-03-05 — progress behaviour belongs to EPIC-05

> - Progress updates blocked for a Completed or Archived Goal, 100% never completing, Reopen creating no Progress Event (GOAL-AC-22, 25, 26, 29) → EPIC-05.

### docs/stories/epic-02/decisions.md

#### D-02-10 — Project response shape (precedent named by the story)

> - **Decision:** A Project in an API response is `{ id, name (stored form), description: string | null, priority: "P1"|"P2"|"P3", status: "active"|"archived" (derived from archived_at), version, createdAt }`; `name_key` is never returned. Create answers `201` with it (no `Location` header); a duplicate is `409 project_name_taken` with `fieldErrors.name`. The read, edit, archive and restore endpoints return the same shape.

## Existing code

| What                                                                              | Where                                                                                                                                     | Use                                                                                                                                                                                                    |
| --------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `GoalsController` (`POST /goals`, `createGoal`), error mapping pattern            | `apps/api/src/modules/goals/presentation/goals.controller.ts`                                                                             | add the `GET /goals/:id` handler here; map `WorkspaceResourceNotFoundError` → `404 goal_not_found`, `WorkspaceAccessDeniedError` → `403 forbidden`                                                     |
| `GoalResponseDto` (D-03-15) and `GoalView`                                        | `goals/presentation/goal.response.dto.ts`, `goals/application/goal-repository.ts`                                                         | the base shape; the Project part is added per Q1                                                                                                                                                       |
| `GoalRepository` port — only `create` today                                       | `goals/application/goal-repository.ts`                                                                                                    | gains a read by ID returning the owner `workspaceId` and the view, mirroring `ProjectRepository.findById` (`{ workspaceId, project } \| null`)                                                         |
| `PrismaGoalRepository`, `GoalRow`, `toGoalView`                                   | `goals/infrastructure/prisma-goal-repository.ts`                                                                                          | reuse; raw SQL with `to_char(deadline, 'YYYY-MM-DD')` and `archived_at IS NOT NULL AS archived` keeps `deadline` a string (ADR-006; the comment on `create` explains why the typed client is not used) |
| `GetProject` use case                                                             | `projects/application/get-project.ts`                                                                                                     | precedent: one short `UnitOfWork.run`, `CallerWorkspace.of`, load by ID, `assertWorkspaceResource`                                                                                                     |
| `ProjectIdParamDto` (`@IsUUID`)                                                   | `projects/presentation/project-id.param.dto.ts`                                                                                           | precedent only; `goals` cannot import another module's `presentation/` → its own Goal ID param DTO                                                                                                     |
| `assertWorkspaceResource`, `WorkspaceResourceType = 'project'`, `CallerWorkspace` | `workspaces/contracts/index.ts`, `workspaces/application/workspace-resource-access.ts`                                                    | reuse; `WorkspaceResourceType` gains `'goal'` (pattern 08)                                                                                                                                             |
| `ProjectReferences.lockForNewChild`                                               | `projects/application/project-references.ts`, exported by `projects/contracts`                                                            | **not** the read's method: it locks `FOR SHARE`, runs the Project's own 404/403 and returns only `{ archived }` (no name)                                                                              |
| `ProjectRepository.findById`                                                      | `projects/application/project-repository.ts`                                                                                              | what a new non-locking `projects` contract read can sit on (returns the Project view with `name`, `status`)                                                                                            |
| Goals table                                                                       | `apps/api/prisma/schema.prisma` `model Goal`; migration `20261202215027_add_goals`                                                        | `status` enum, `archived_at`, `progress smallint 0–100`, `deadline date`, `version`; FKs to `workspaces` and `projects`                                                                                |
| Test fixtures                                                                     | `apps/api/test/support/goal-fixtures.ts` (`insertGoal`, `goalRowsOf`), `project-fixtures.ts` (`createUserWithWorkspace`, `insertProject`) | `insertGoal` sets only name, priority, archived; tests that seed `progress`, `status`, `description`, `deadline` extend it                                                                             |
| e2e of Create Goal, OpenAPI drift test                                            | `apps/api/test/goals-create.e2e-spec.ts`, `test/openapi.e2e-spec.ts`                                                                      | style for the new e2e; the OpenAPI document and `packages/api-client` are regenerated (pattern 07)                                                                                                     |

No `dependency_spec` (story `depends_on: null`); US-03-01-api's code is on the branch (commit `b3a60a5`).

## Answered by the repository

| #   | Question                                                      | Answer                                                                                                                                                                                                                                                                                                                                                                                                                         | Source                                                                                   |
| --- | ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------- |
| R1  | How is a foreign or unknown Goal ID answered?                 | Load by ID only (no Workspace or archive filter), then `assertWorkspaceResource` with resource type `'goal'`: no row `404 goal_not_found`, other Workspace `403 forbidden` plus the helper's one `warn`; `404` not logged                                                                                                                                                                                                      | ADR-011, pattern 08, D-02-16                                                             |
| R2  | Malformed ID?                                                 | `400 validation_failed`, `fieldErrors.id` `is_uuid`, through a Goal ID param DTO with `@IsUUID`                                                                                                                                                                                                                                                                                                                                | ADR-005 Consequences, ADR-008, pattern 07                                                |
| R3  | No session?                                                   | `SessionGuard`: `401 session_invalid`, or `401 session_expired` past a lifetime limit                                                                                                                                                                                                                                                                                                                                          | pattern 08                                                                               |
| R4  | Are Archived Goals and Goals of an Archived Project readable? | Yes, `200`: Goal Details has Active, Completed, Archived and parent-archived states; a read changes nothing                                                                                                                                                                                                                                                                                                                    | epic §3 Goal Details row, §6 row 16, §2.4                                                |
| R5  | Where do the Project's name and archive state come from?      | A new **non-locking** read method in `projects/contracts`, called inside the same short Unit of Work after the Goal's load-then-check. The Goal row and the Project row are always of the same Workspace (create checks it), so no second 403 applies. `goals` never joins `app.projects` (root §3.6, apps/api backend rules). Name and signature: plan. Module map's `ProjectReferences` line changes at acceptance (Promote) | root AGENTS.md §3.6, module map, D-02-02, pattern 01 (reads go through `UnitOfWork.run`) |
| R6  | Does the read lock the Project (D-03-14)?                     | No: D-03-14 is for creating a child and later mutations; a read takes no lock                                                                                                                                                                                                                                                                                                                                                  | D-03-14, pattern 01                                                                      |
| R7  | How is "no delete" proven (AC-4)?                             | No `DELETE` handler is registered: `DELETE /api/v1/goals/:id` answers `404 route_not_found`, and the OpenAPI document has no `delete` operation under `/goals`                                                                                                                                                                                                                                                                 | GOAL-AC-37, epic §2.3.12, pattern 07                                                     |
| R8  | 100% stays Active (AC-2)?                                     | The read reports the stored `status`; nothing derives status from `progress`. Tests seed `progress = 100` with SQL (no endpoint changes progress until EPIC-05). The behaviour of progress updates stays with EPIC-05 (D-03-05); this story proves only the read                                                                                                                                                               | story notes, D-03-05, BR-010                                                             |
| R9  | `createdAt`, Overdue?                                         | `createdAt` is returned (D-03-15) although AC-1 omits it; no Overdue field (US-03-12-api, D-03-03)                                                                                                                                                                                                                                                                                                                             | D-03-15, D-03-03                                                                         |
| R10 | Wire formats?                                                 | IDs lowercase UUID strings; `deadline` `YYYY-MM-DD` or `null`; `createdAt` ISO 8601 UTC with ms                                                                                                                                                                                                                                                                                                                                | ADR-005, ADR-006                                                                         |
| R11 | Tests required?                                               | Unit: use case with fakes. e2e: `200` per state (Active, Completed, Active at 100%, Archived, under an Archived Project), `404`, `403` as a user of another Workspace (ADR-011 Tests), `400`, `401`, `DELETE` → `404 route_not_found`, OpenAPI drift                                                                                                                                                                           | ADR-011 Tests, pattern 03, pattern 07                                                    |
| R12 | Does FR-016 bind this read?                                   | Only as the story's reference: FR-016 is Create Goal. No FR names the Goal Details read; the binding rules are BR-010, BR-011, NFR-002, GOAL-AC-22/37/39                                                                                                                                                                                                                                                                       | BRD §8.4                                                                                 |

## Questions for the human

### Q1 [response] — blocking

- **Question:** How does the answer carry the Project's ID, name and archive state (AC-1)? D-03-15
  says the base shape "carries no Project name or Project state, and a read story adds what its
  screen needs".
  - (a) The D-03-15 fields unchanged (`projectId` kept) plus a nested
    `project: { id, name, archived: boolean }`.
  - (b) As (a), but the Project state is `status: "active"|"archived"`, the field of D-02-10.
  - (c) Flat fields `projectName`, `projectArchived` next to `projectId`.
- **Why it matters:** fixes the DTO, the OpenAPI schema, the generated client, and what every web
  Goal story reads. `archived` on both the Goal and its Project must not be confused (epic §6.1
  item 6, AC-3).
- **Recommended:** (a). The nested object keeps the Goal's own `status`/`archived` and the
  Project's state clearly apart (AC-3). Using `archived: boolean` gives the same meaning the same
  name as on the Goal. `projectId` stays so the base shape is unchanged.

### Q2 [response] — blocking

- **Question:** Which Goal endpoints return the extended shape? The story says the response shape
  "is shared by every later Goal endpoint". D-03-15 adds the Project part only for the read story
  that needs it, and Create already returns the base shape.
  - (a) Only `GET /goals/:id` returns the details shape (base + Project part). Create, Edit,
    Archive, Restore, Complete and Reopen return the base D-03-15 shape. The web re-reads Goal
    Details on the server after a mutation (ADR-019, epic §7).
  - (b) `GET /goals/:id` and every later single-Goal endpoint (Edit, Archive, Restore, Complete,
    Reopen) return the details shape. Create stays as delivered.
  - (c) All single-Goal endpoints return the details shape, and Create is changed too.
- **Why it matters:** this decides whether each later mutation story also reads the Project
  through the contract, and whether US-03-01-api's delivered contract changes. The answer is an
  epic-wide decision (a `D-03-nn` that amends D-03-15).
- **Recommended:** (b). Every single-Goal answer then shows the same, full state. This matches the
  D-02-10 precedent ("The read, edit, archive and restore endpoints return the same shape"), and
  a mutation already loads the Goal, so adding the Project read costs one more query. Create stays
  as it is, so no delivered contract changes.

## Needs an ADR

None.

## Drift

None. The story's AC-2 cites GOAL-AC-22, which D-03-05 assigns to EPIC-05. This is not a
conflict: here it binds only what the read reports for a seeded value (R8).
