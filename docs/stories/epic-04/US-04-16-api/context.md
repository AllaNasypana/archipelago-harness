---
artifact_type: context
story: US-04-16-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-12-08T22:04:44Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-04/US-04-16-api/story.md, version: 4 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: apps/api/AGENTS.md, commit: 6713c3d23d6b }
  - { path: apps/api/docs/api-patterns.md, commit: 28a663ec822b }
  - { path: docs/architecture/module-map.md, commit: 28a663ec822b }
  - { path: apps/api/docs/patterns/01-unit-of-work.md, commit: 3d8739774d61 }
  - { path: apps/api/docs/patterns/03-tests.md, commit: 55684421d422 }
  - { path: apps/api/docs/patterns/06-persistence-logging.md, commit: b6de1b9b17ff }
  - { path: apps/api/docs/patterns/07-http-errors.md, commit: 029257e94af5 }
  - { path: apps/api/docs/patterns/08-authentication.md, commit: 1f3f21fa4547 }
---

# US-04-16-api — Context

## Story in one line

`POST /api/v1/contributions` (delivered by US-04-04-api) learns the repeat of ADR-016 §3: a
create whose `requestId` already produced a Contribution in the caller's Workspace answers `200`
with that stored Contribution (first request wins, no second row), instead of today's untested
`500` on the `(workspace_id, request_id)` unique index. No migration, no new endpoint, no new
module; a `200` response is added to the OpenAPI contract. Parent requirement: FR-022 (Add
Contribution); the binding rules are NFR-003 (D30) and NFR-002.

## Sources

### docs/product/archipelago-business-requirements.md

#### NFR-002 — Workspace isolation

> - **Requirement:** Every read and write is authorized server-side against the user's Workspace; guessing IDs grants nothing; UI visibility is not authorization.

#### NFR-003 — Integrity under concurrency (D30)

> - **Requirement (cont., D30):** Repeating an action after an unclear failure never applies it twice: a repeated save creates no duplicate Contribution, and repeating Archive, Restore, Complete, Reopen or Finalize on an item already in that state succeeds without any further effect. The application never repeats a change on its own; the user sees the current state and decides.

#### Q31 — D30

> - **Decision:** D30 — No duplicate Contribution on a repeated save; a repeated Archive / Restore / Complete / Reopen / Finalize succeeds without further effect; no automatic repeat of a change. Mechanism: ADR-016. Affects NFR-003, BR-029, EPIC-02…EPIC-08.

### docs/epics/EPIC-04_Contributions_Management.md

#### §2 — `goalId`

> | `goalId` | Required Goal reference; immutable after creation. |

#### §11 — Repeated save

> - **Repeated save.** Create Contribution carries a client-generated `requestId`; a repeat after an unclear failure returns the Contribution already created and never adds a second one (BRD NFR-003, D30; ADR-016 §3). Two deliberate identical entries stay possible: each opened dialog has its own `requestId`. A repeated delete of an entry that is already gone is shown as done.

#### CON-AC-08

> - **CON-AC-08:** Multiple Contributions for one Goal on one day are allowed.

#### CON-AC-24

> - **CON-AC-24:** Goal is immutable after Contribution creation.

#### CON-AC-40

> - **CON-AC-40:** Backend validates Workspace access, lifecycle restrictions, dates, duration, and week finalization independently of UI.

### docs/epics/EPIC-03_Goals_Management.md

#### GOAL-AC-09

> - **GOAL-AC-09:** Project is immutable after Goal creation.

### docs/adr/ADR-016-idempotent-mutations.md

#### §3 — Creates without a natural key: key and index

> - A create whose duplicates are legitimate takes a client-generated `requestId` (UUID, required) in the request body. In the MVP this is **Create Contribution**; any later create of this kind follows the same rule.

> - The row stores it (`request_id uuid NOT NULL`) under a unique index `(workspace_id, request_id)`. The use case writes; on a unique violation of that index it loads the existing row and returns it.

#### §3 — Status and first wins

> - The first request answers `201`; a repeat answers `200` with the same resource. Both are success for the client. _(detail)_

> - The first request wins: a repeat with the same `requestId` and a different payload returns the stored resource unchanged. _(detail)_

#### §3 — Scope and visibility

> - `requestId` is not a secret and not an ID of the resource; it is never returned and never used in a URL. It is scoped to the Workspace, so a key of another Workspace can never match.

#### §3 — Deleted meanwhile

> - If the row was deleted meanwhile, a late repeat creates a new one. Accepted: a hard delete keeps no trace, and the window is a repeat arriving after the user deleted the entry. _(detail)_

#### §6 — No automatic retry

> - Neither the BFF nor a mutation hook repeats a mutation on its own. Queries (`GET`) are not affected.

### docs/adr/ADR-011-workspace-scoping.md

#### Decision — ownership column

> Every table that holds Workspace data carries `workspace_id uuid NOT NULL` with a foreign key to `app.workspaces` — child tables too (a Goal, a Contribution, a Progress Event, a plan version, a Reflection), not only the root of an aggregate.

> Indexes and unique constraints that scope by Workspace start with `workspace_id`.

#### Decision — references in a request

> - **References in a request** (a `projectId` when creating a Goal, a `goalId` when adding a Contribution) are resolved through the owning module's contract with the caller's `workspaceId` and follow the same `404` / `403` rule.

### docs/adr/ADR-008-api-error-format.md

#### Decision — status → code

> - **Status → typical code:** `400 validation_failed` (with `fieldErrors`), `401` for authentication failures (`invalid_credentials`, `session_invalid`), `403 forbidden`, `404 <resource>_not_found`, `409` for conflicts (`email_already_registered`), `422` for a business rule refusing a valid request, `429 rate_limited`, `500 internal_error`.

### docs/adr/ADR-012-optimistic-concurrency.md

#### Decision — Read

> - **Read.** Every response DTO of such a resource includes `version`.

### docs/stories/epic-04/decisions.md

#### D-04-12 — items 2 and 7

> 2. **Repeated create** (the repeat of ADR-016 §3; the old AC-4 of Create) is its own api story, US-04-16-api, `risk: normal`, right after Create. The web stories that send `requestId` (US-04-04-web, US-04-12-web) depend on it. Create has no repeat behaviour until US-04-16-api is DONE; no consumer calls Create before then and the epic merges into `dev` only after it, so ADR-016 §3 holds when the epic merges.

> 7. **`requestId`:** Create (US-04-04-api) takes the required `requestId` and stores it; the column is `request_id uuid NOT NULL` with the unique index `(workspace_id, request_id)`, exactly as ADR-016 §3, created in the migration that creates the table. Create has no repeat behaviour. US-04-16-api adds only the repeat: on a violation of that index it returns the Contribution already created with `200`; it has no migration.

#### D-04-20 — Goal eligibility refusals

> It throws domain errors with codes that every caller (Create, Edit, Delete) maps the same way: `409 project_archived`, `409 goal_archived`, `409 goal_completed`, `422 goal_not_active_on_date`.

#### D-04-23 — Refusal order of Create

> Refusals apply in this order: `400 validation_failed` → `422 date_in_future` (before any week lock, so no row is created for a future week) → `409 week_finalized` → `404 goal_not_found` / `403 forbidden` → the D-04-20 order.

#### D-04-24 — A repeated create is found before Create's refusals

> - **Decision:** A Create Contribution whose `requestId` already created a Contribution in the
>   caller's Workspace answers `200` with that stored Contribution before any of Create's refusals
>   (D-04-23 order, D-04-20 codes): only `400 validation_failed` comes first. A repeat therefore
>   never shows a refusal for an entry that was saved, whatever its own values and whatever changed
>   since (week finalized, Goal archived or completed). The unique-index violation of ADR-016 §3
>   stays as the path for two simultaneous first requests. Web stories treat `200` and `201` alike.

## Existing code

| What                                                                                                                        | Where                                                                                                                                                                                                                                                                                              | Use                                                                                  |
| --------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| Create use case: `CallerWorkspace.of`, then `ContributionGate.run(…, write, tx)` in one `UnitOfWork.run`                    | `apps/api/src/modules/contributions/application/create-contribution.ts`                                                                                                                                                                                                                            | extend with the repeat; `ContributionView = StoredContribution & { projectId }`      |
| `ContributionGate` (future date → `weekOf` + `assertOpen` → `GoalReferences.lockForNew`/`lockForExisting` → caller's write) | `…/contributions/application/contribution-gate.ts`                                                                                                                                                                                                                                                 | reused by Edit/Delete (D-04-12 item 3); change only if Q1 needs it                   |
| `ContributionRepository.create` (only method)                                                                               | `…/contributions/application/contribution-repository.ts`                                                                                                                                                                                                                                           | add a read by `(workspaceId, requestId)` or an insert that reports a conflict        |
| `PrismaContributionRepository.create`: raw `INSERT … RETURNING`, `date` via `::date` / `to_char`                            | `…/contributions/infrastructure/prisma-contribution-repository.ts`                                                                                                                                                                                                                                 | doc comment says the unique violation "goes out unchanged" — this story changes that |
| Unique index `contributions_workspace_id_request_id_key` on `(workspace_id, request_id)`, `request_id uuid NOT NULL`        | `apps/api/prisma/schema.prisma` (model `Contribution`), migration `20261208215408_add_contributions`                                                                                                                                                                                               | no migration (D-04-12 item 7)                                                        |
| Controller `POST /contributions`: `@HttpCode(201)`, only `@ApiCreatedResponse`, `toApiError` mapping (D-04-20, D-04-23)     | `…/contributions/presentation/contributions.controller.ts`                                                                                                                                                                                                                                         | needs a per-call `201`/`200` and an `@ApiOkResponse`                                 |
| `ContributionResponseDto.from(view)` — seven fields, no `requestId`                                                         | `…/contributions/presentation/contribution.response.dto.ts`                                                                                                                                                                                                                                        | same body for `200`                                                                  |
| `GoalReferences` — only locking methods `lockForNew`, `lockForExisting`, returning `{ goalId, projectId }`                  | `apps/api/src/modules/goals/application/goal-references.ts` (via `goals/contracts`)                                                                                                                                                                                                                | source of `projectId`; `contributions` never reads Goal tables (epic §11)            |
| Tests to extend                                                                                                             | `test/contributions-create.e2e-spec.ts`, `…/application/create-contribution.spec.ts`, `…/application/create-contribution.race.int-spec.ts`, `…/infrastructure/prisma-contribution-repository.int-spec.ts` (test "keeps (workspace, request_id) unique at the database, without an HTTP behaviour") | fixtures: `test/support/contribution-fixtures.ts`, `contributions-test-module.ts`    |
| Create story artifacts                                                                                                      | `docs/stories/epic-04/US-04-04-api/spec.md` (AC, codes), `clarification.md` Q6/C3 (duplicate `requestId` → `500` until this story)                                                                                                                                                                 | the behaviour this story replaces                                                    |

## Answered by the repository

| #   | Question                                                                | Answer                                                                                                                                                                                                                                                                                                                                           | Source                                                         |
| --- | ----------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------- |
| R1  | Which error does a raw-insert unique violation raise?                   | `P2010`, not `P2002`: match `meta.driverAdapterError.cause.kind === 'UniqueConstraintViolation'` and `cause.constraint.index` = `contributions_workspace_id_request_id_key`; rethrow any other error. The `P2002` helpers in `projects`/`identity` do not apply                                                                                  | pattern 06 (US-03-01-api), `prisma-contribution-repository.ts` |
| R2  | Can the stored row be loaded in the transaction that hit the violation? | No: PostgreSQL aborts the transaction, and `UnitOfWork.run` rolls back and rethrows unchanged. The plan chooses among a fresh Unit of Work after the rollback, a savepoint, or `INSERT … ON CONFLICT (workspace_id, request_id) DO NOTHING` followed by a read in the same `tx`                                                                  | pattern 01, ADR-016 §3                                         |
| R3  | Two simultaneous first requests with one `requestId`?                   | The second insert waits on the index until the first commits, then conflicts; under `READ COMMITTED` a new statement sees the committed row → one `201`, one `200`, one row. Prove with an int test (pattern 03)                                                                                                                                 | pattern 01 (no stricter isolation, no automatic retry)         |
| R4  | Where does `projectId` of the returned Contribution come from?          | It is fixed for the stored row: its Goal never changes (epic §2, CON-AC-24) and the Goal's Project never changes (GOAL-AC-09). When the gate's locked Goal is the stored `goalId`, its `projectId` is correct; a repeat naming another Goal (AC-2) needs the stored Goal's `projectId` through the `goals` contract, never a read of Goal tables | epic §11, `apps/api/AGENTS.md`                                 |
| R5  | What body does a repeat return?                                         | The Contribution as stored now: the seven fields of `ContributionResponseDto`, its current `version`, no `requestId`                                                                                                                                                                                                                             | ADR-016 §3, ADR-012 Read, e2e "without requestId"              |
| R6  | Is a repeat compared with the stored payload?                           | No: first wins, the stored resource is returned unchanged; no `409` on a different payload                                                                                                                                                                                                                                                       | ADR-016 §3 _(detail)_                                          |
| R7  | Another Workspace with the same `requestId`?                            | Never matches: the index starts with `workspace_id`; that Workspace gets its own `201`                                                                                                                                                                                                                                                           | ADR-016 §3, ADR-011 (AC-3)                                     |
| R8  | Same values, another `requestId`?                                       | A second row with `201` (CON-AC-08); already covered by the US-04-04-api e2e "AC-2a"                                                                                                                                                                                                                                                             | epic §11, `contributions-create.e2e-spec.ts`                   |
| R9  | A repeat after the row was deleted?                                     | Creates a new row (ADR-016 §3 detail). Not testable yet: Delete is US-04-08-api                                                                                                                                                                                                                                                                  | ADR-016 §3                                                     |
| R10 | Contract change?                                                        | Add `200` (`ContributionResponseDto`) to `createContribution`, run `openapi:generate`; `test/openapi.e2e-spec.ts` fails on drift; both files are committed                                                                                                                                                                                       | pattern 07                                                     |
| R11 | Does the BFF or the web retry?                                          | No; every repeat is a person's action, so no server-side retry is added either                                                                                                                                                                                                                                                                   | ADR-016 §6, pattern 01                                         |
| R12 | Promote at HUMAN_ACCEPTANCE                                             | `apps/api/docs/api-patterns.md` §4, row "Repeated mutations": repeat of a create delivered (story Notes)                                                                                                                                                                                                                                         | story.md                                                       |

## Questions for the human

### Q1 [rules] — blocking

- **Question:** Does a repeat pass through Create's refusals before the stored Contribution is
  returned? ADR-016 §3 and D-04-12 item 7 put the repeat on the index violation, which today
  comes after the gate (D-04-23: `date_in_future` → `week_finalized` → `goal_not_found` /
  `forbidden` → the D-04-20 codes). Then a repeat answers a refusal although the entry exists
  when, between the first request and the repeat, the week was finalized or the Goal was
  archived or completed — and, under AC-2 ("different values"), when the repeat's own values
  fail a check (a future date, a foreign or archived `goalId`). NFR-003 D30 says a repeat
  "never applies it twice"; AC-2 says the stored Contribution is returned for different values.
- **Why it matters:** the order of steps in the use case, which ACs and e2e cases exist (repeat
  after a finalized week / archived Goal; repeat with a foreign `goalId`), and whether Q2 arises.
- **Recommended:** (B) Inside the Unit of Work, right after `CallerWorkspace.of`, look the row up
  by `(workspace_id, request_id)`; found → `200` with it, before the gate. The violation path
  stays only for two concurrent first requests (R3). DTO validation (`400`) still comes first.
  Reason: it matches AC-2 unqualified and D30 (the save happened, so it is a success), and the
  lookup is read-only and scoped to the caller's Workspace, so it reveals nothing (AC-3). The
  alternative (A), literal ADR-016 §3 text: the repeat runs every check on its own values and
  only the insert's violation returns the row; simpler, but a repeat can then show a refusal
  for a saved entry, and AC-2 holds only for values that pass the checks.

### Q2 [response] — non-blocking (only if Q1 = B or a different `goalId` reaches the stored row)

- **Question:** For a repeat whose `goalId` differs from the stored one, where does `projectId`
  come from (R4)? `GoalReferences` has only locking methods that also refuse.
- **Why it matters:** a new `goals` contract method widens the story into a second module.
- **Recommended:** add a non-locking read to `GoalReferences` that returns `{ goalId, projectId }`
  after `assertWorkspaceResource`, like `ProjectReferences.summaryOf` (pattern 08), called only
  for the stored `goalId`; it is a plan-level change in `goals/application` with unit tests.
  Alternative: the module keeps the Goal's `projectId` itself — rejected, it would need a new
  column (no migration, D-04-12 item 7).

## Needs an ADR

None. ADR-016 §3 covers the mechanism; Q1 is a story-level reading of its order.

## Drift

None.
