---
artifact_type: context
story: US-03-09-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-04T07:45:02Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-03/US-03-09-api/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: apps/api/AGENTS.md, commit: 6713c3d23d6b }
  - { path: apps/api/docs/api-patterns.md, commit: 6713c3d23d6b }
  - { path: docs/architecture/module-map.md, commit: e33fd3c4c75d }
  - { path: apps/api/docs/patterns/03-tests.md, commit: 876a4643c716 }
  - { path: apps/api/docs/patterns/07-http-errors.md, commit: 69b342d1171d }
  - { path: apps/api/docs/patterns/08-authentication.md, commit: 8ec7c99ebc6d }
  - { path: apps/api/docs/patterns/10-lists.md, commit: 17d13e09a788 }
---

# US-03-09-api — Context

## Story in one line

A read-only `goals` endpoint that answers, for the caller's Workspace, how many Goals each Project
has — every Goal counted whatever its status or archive flag — so the Projects List (US-03-09-web)
can replace the placeholder `0` of D-02-01 without `projects` ever calling `goals` (D-03-04).

## Sources

### docs/product/archipelago-business-requirements.md

#### FR-013 — List and filter Projects

> - **Acceptance criteria:** Table Name/Priority/Goals Count/Actions; filters Active/Archived/All; order P1→P3 then Name A–Z; Goals Count includes archived Goals; default view Active.

#### NFR-002 — Workspace isolation

> - **Requirement:** Every read and write is authorized server-side against the user's Workspace; guessing IDs grants nothing; UI visibility is not authorization.

#### BR-010 — Goal lifecycle and completion (what "Active, Completed and archived" means)

> - **Rule:** Status (Active/Completed) and Archived are independent.

### docs/epics/EPIC-02_Projects_Management.md

#### PRJ-BR-012

> | PRJ-BR-012 | Goals Count includes every associated Goal, including archived Goals. |

#### PRJ-AC-012

> - **PRJ-AC-012:** Goals Count includes archived Goals.

#### §7 Cross-epic contract with EPIC-03

> - Details and Goals Count include archived Goals, preserving their individual statuses.

#### §8 Edge case

> | Archived Project has archived Goals | Goals Count includes them |

### docs/stories/epic-02/decisions.md

#### D-02-01 — Decision

> - **Decision:** (b). The Projects List has the Goals column and Project Details has a Goals section
>   now; with no Goals in EPIC-02 the column shows `0` and the section shows "No goals yet" (HTML
>   mockups 01 and 03, `docs/design/README.md` → EPIC-02). The api stories return no Goal data.
>   EPIC-03 replaces both with real data.

### docs/epics/EPIC-03_Goals_Management.md

#### §2.1 Goal fields — Status, Archived

> | Status | `Active` or `Completed`. |

> | Archived | Independent archive flag, separate from status. |

#### GOAL-AC-39

> - **GOAL-AC-39:** Every read and mutation is authorized for the correct Workspace; cross-Workspace access is rejected.

#### §7 Engineering choices

> This document intentionally does **not** prescribe endpoint names, database indexes, domain event names or the exact internal Progress Event implementation; those are engineering design decisions unless separately approved.

### docs/stories/epic-03/decisions.md

#### D-03-04 — Where the Projects pages read their Goals

> - **Decision:** `goals` depends on `projects`, never the reverse (module map), so the Projects
>   pages get their Goal data from the `goals` module: the Projects List shows a per-Project count
>   from a `goals` read (US-03-09-api), Project Details lists the Project's Goals through the Goals
>   list read with that Project and every archive view (US-03-04-api). The web composes both on the
>   server (ADR-019 gate); the `projects` endpoints stay as they are. Endpoint and read-model shape
>   are settled at the stories' SPECIFICATION.

### docs/adr/ADR-011-workspace-scoping.md

#### Decision — Resolution

> - **Resolution.** The `workspaces` module publishes one application contract that returns the
>   caller's Workspace for a `userId` inside the caller's transaction. A use case takes
>   `principal.userId` (`@CurrentPrincipal()`, api-patterns §8), resolves the Workspace through that
>   contract, and passes `workspaceId` on. No endpoint accepts a Workspace ID from the URL, query or
>   body.

#### Decision — Lists and searches

> - **Lists and searches** always filter by `workspace_id`. They never return a row of another
>   Workspace and never answer `403`.

#### Decision — References in a request

> - **References in a request** (a `projectId` when creating a Goal, a `goalId` when adding a
>   Contribution) are resolved through the owning module's contract with the caller's `workspaceId`
>   and follow the same `404` / `403` rule.

#### Decision — Tests

> - **Tests.** Every module has an integration or e2e test that reads and mutates each of its
>   resources as a user of another Workspace and expects `403`, and lists them and expects an empty
>   result.

### docs/adr/ADR-013-pagination.md

#### Decision — Response

> - **Response.** One envelope for every list endpoint:

#### Decision — Unpaged lists

> - **Unpaged lists.** Projects and Goals lists use the same envelope with the default limit of
>   100, and the web follows `nextCursor` until it is `null`, so the table shows every row. If a
>   Workspace outgrows this, the list gets a page size in its epic; the API does not change.

### docs/adr/ADR-008-api-error-format.md

#### Decision — Status → typical code

> - **Status → typical code:** `400 validation_failed` (with `fieldErrors`), `401` for
>   authentication failures (`invalid_credentials`, `session_invalid`), `403 forbidden`,
>   `404 <resource>_not_found`, `409` for conflicts (`email_already_registered`), `422` for a
>   business rule refusing a valid request, `429 rate_limited`, `500 internal_error`.

#### Decision — OpenAPI

> - **OpenAPI:** one `ApiError` schema, referenced by every endpoint's error responses with the
>   codes it can return.

### docs/adr/ADR-019-list-reads.md

#### Decision — Server gate

> - **Server gate** — a list that shows every row (no Load More) and changes only by navigation:
>   Projects, Goals. The gate reads through `lib/api` and follows `nextCursor` to the end
>   (ADR-013 → Unpaged lists).

#### Decision — One list, one place

> - **One list, one place.** A list is never read in both; a page may hold a gate-read part and a
>   TanStack part when they are different data.

### docs/adr/ADR-005-id-strategy.md

#### Consequences — UUID validation

> - Request DTOs that take an ID validate it as a UUID (`class-validator` `IsUUID`).

## Existing code

| What | Where | Use |
| --- | --- | --- |
| `ListGoals` — Unit of Work → `CallerWorkspace.of` → repository read scoped by `workspaceId` | `apps/api/src/modules/goals/application/list-goals.ts` | the shape of the new read use case |
| `GoalRepository` port, `PrismaGoalRepository` (`$queryRaw`, `WHERE workspace_id = …`) | `goals/application/goal-repository.ts`, `goals/infrastructure/prisma-goal-repository.ts` | add the count query here; never read `projects` tables |
| `goals` table: `workspace_id`, `project_id`, `status`, `archived_at`; indexes only unique `(project_id, name_key)` and `(id, workspace_id)` | `apps/api/prisma/schema.prisma` → `model Goal` | count rows grouped by `project_id`; archived = `archived_at IS NOT NULL` |
| `GoalsController` with `@Get()` (list) and `@Get(':id')` (`GoalIdParamDto`, UUID) | `goals/presentation/goals.controller.ts` | a literal sub-path under `/goals` (e.g. `/goals/counts`) must be declared before `:id`, or it answers `400` |
| `SessionGuard`, `@CurrentPrincipal()` → `401 session_invalid` / `session_expired` | `identity/contracts/` (pattern 08) | AC-3 needs no new code |
| `ProjectReferences.summariesOf` (Workspace-filtered, missing ID = `500`) | `projects/contracts/` | only if a shape needs Project data; the count itself does not |
| `Page<T>`, `pageOf` | `apps/api/src/common/page.ts` | only if the answer is a list envelope (Q2) |
| Fixtures, test module | `test/support/goal-fixtures.ts`, `project-fixtures.ts`, `goals-test-module.ts`; e2e precedent `test/goals-list.e2e-spec.ts` | Goals in each state across two Workspaces |
| OpenAPI drift check | `test/openapi.e2e-spec.ts`; `pnpm --filter @archipelago/api openapi:generate` | the new operation and schema are generated and committed |
| Web consumer: `listProjects` follows `nextCursor` to the end (every Project ID of the view, any filter) | `apps/web/src/lib/api/list-projects.ts` | US-03-09-web joins counts by `projectId` on the server |

## Answered by the repository

| # | Question | Answer | Source |
| --- | --- | --- | --- |
| R1 | Which Goals count? | Every Goal of the Project: Active, Completed, archived or not; the Project's own archive state does not matter (counts are needed in every Projects filter) | FR-013, PRJ-BR-012, PRJ-AC-012, EPIC-02 §7, §8 row |
| R2 | Which module and endpoint owner? | `goals`, a `GET` under the goals controller; `projects` endpoints unchanged; no new module dependency (`goals` → `projects` exists) | D-03-04, module map |
| R3 | Workspace scoping? | Workspace from `principal.userId` via `CallerWorkspace` in the read's Unit of Work; query filters `workspace_id`; no Workspace ID in the request; another Workspace's Goals are never counted | ADR-011 Resolution, Lists; pattern 08 |
| R4 | No session? | `401 session_invalid` / `session_expired` from `SessionGuard`; error body per ADR-008 | pattern 08, ADR-008 |
| R5 | Schema change? | None: read only, no new table, no migration; no new index for MVP scale (one group-by over ≤ a Workspace's Goals) | story Notes "read only"; NFR-009; epic §7 (indexes are engineering) |
| R6 | Foreign or unknown `projectId` in a read filter today? | `200` with an empty result, never `403` (Goals list precedent) | ADR-011 Lists; `goals-list.e2e-spec.ts` "never 403 (AC-5)" |
| R7 | A Project without Goals? | It has no row in `goals`; `goals` cannot see Project IDs without a `projects` contract call. AC-2 "count is 0" is either an explicit `0` for a requested ID or the absence of the Project from a Workspace-wide answer (Q1) | schema; module rule (no reading other modules' tables) |
| R8 | Locking / concurrency? | Plain read in one Unit of Work; no lock, no `version` | NFR-003 covers writes only |
| R9 | Test levels | unit (use case with fakes), integration (`PrismaGoalRepository` count query, cross-Workspace), e2e (`200`, `401`, OpenAPI) | pattern 03, ADR-011 Tests |

## Questions for the human

### Q1 [response] — non-blocking (the story and D-03-04 defer the shape to SPECIFICATION; an answer now saves a spec round)

- **Question:** What does the count read take and return?
  - (a) **Whole Workspace:** `GET /api/v1/goals/counts` with no parameters returns one entry per
    Project of the caller's Workspace that has at least one Goal (`{ projectId, goalCount }`); a
    Project absent from the answer has 0 Goals.
  - (b) **Requested Projects:** the caller sends the Project IDs (≤100, one Projects page,
    `IsUUID` per ADR-005) and gets exactly one entry per requested ID, `0` included.
- **Why it matters:** (b) needs a limit, repeated-query-param validation, batching per Projects
  page in the web, and a rule for foreign/unknown IDs (Q3); (a) needs none, and the web joins once
  for every filter (Active/Archived/All). AC-2 is tested as "absent" under (a), as `0` under (b).
- **Recommended:** (a) — one group-by query, nothing to validate, independent of the Projects
  filter and page size; the web treats a missing Project as 0 (US-03-09-web).

### Q2 [response] — non-blocking

- **Question:** Is the counts read a "list endpoint" under ADR-013 ("One envelope for every list
  endpoint"), i.e. `{ items, nextCursor }` with `limit`/`cursor`?
- **Why it matters:** a cursor over an aggregate adds a tuple codec, a validator and a web loop for
  a result bounded by the number of Projects; without the envelope, the spec must say why ADR-013
  does not apply.
- **Recommended:** an aggregate read model, not a list of resources: `{ items: [{ projectId,
  goalCount }] }` without cursor or limit (bounded by the Workspace's Projects). If the human reads
  ADR-013 as binding here, the alternative is the full envelope: `pageOf`, `limit` 1–100 (default
  100) and a keyset on `projectId` (pattern 10), which the web follows to the end.

### Q3 [authz] — only if Q1 = (b)

- **Question:** A requested `projectId` that does not exist or belongs to another Workspace:
  (a) answered with `0` like any Project without Goals (ADR-011 Lists: never `403`), or
  (b) `404 project_not_found` / `403 forbidden` through `ProjectReferences` (ADR-011 References).
- **Recommended:** (a) — this is a read filter, not a reference a mutation depends on; it matches
  the Goals list precedent (R6) and reveals nothing.

## Needs an ADR

None.

## Drift

None.
