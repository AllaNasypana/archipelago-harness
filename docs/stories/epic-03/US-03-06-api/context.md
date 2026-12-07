---
artifact_type: context
story: US-03-06-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-03T18:24:01Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-03/US-03-06-api/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: apps/api/AGENTS.md, commit: 6713c3d23d6b }
  - { path: apps/api/docs/api-patterns.md, commit: 6713c3d23d6b }
  - { path: apps/api/docs/patterns/01-unit-of-work.md, commit: f7a2f45b7440 }
  - { path: apps/api/docs/patterns/03-tests.md, commit: 876a4643c716 }
  - { path: apps/api/docs/patterns/07-http-errors.md, commit: 69b342d1171d }
  - { path: apps/api/docs/patterns/08-authentication.md, commit: a6517287a159 }
  - { path: docs/architecture/module-map.md, commit: b7b12caafb19 }
---

# US-03-06-api — Context

## Story in one line

An edit endpoint in the `goals` module that replaces a Goal's Name, Description, Priority and
Deadline under optimistic concurrency (`version`), for an Active or Completed Goal that is not
archived and whose Project is not archived, in the caller's Workspace, and answers with the
D-03-17 Goal details shape. Project, status, archive flag and progress never change here.

## Sources

### docs/product/archipelago-business-requirements.md

#### BR-007 (cont., D29) — stored form and comparison, referenced by BR-008

> - **Rule (cont., D29):** Repeated spaces inside a name are stored as one space (`Health  Plan` → `Health Plan`); the 2–100 length is counted on the stored name. Names that differ only by letter case or by the apostrophe character (`'`, `’`, `ʼ`) are the same name.

#### BR-008

> - **Rule:** Project required and immutable; Name 2–100 trimmed, unique per Project (case-insensitive); Description ≤1,000; Priority required, no default; Deadline optional (past allowed); initial state Active, not archived, 0%. Names of archived Goals stay reserved within their Project. The stored form and the comparison of names follow BR-007 (D29).

#### BR-010

> - **Rule:** Status (Active/Completed) and Archived are independent. **Mark as Completed** only for an Active, non-archived Goal at 100% with confirmation; reaching 100% never completes automatically. Completed locks progress and blocks new Contributions until **Reopen**, which keeps progress and creates no Progress Event. Completed Goals may still have metadata edited.

#### BR-011

> - **Rule:** A Goal under an archived Project cannot be edited, completed, reopened, restored, progressed or receive Contributions. If both are archived: Restore Project, then Restore Goal.

#### FR-018

> - **Acceptance criteria:** Active or Completed Goal; Name/Description/Priority/Deadline only; Project read-only; no progress control on this page.

#### NFR-002

> - **Requirement:** Every read and write is authorized server-side against the user's Workspace; guessing IDs grants nothing; UI visibility is not authorization.

#### NFR-003

> - **Requirement:** Name uniqueness, progress updates, plan versions, reflection drafts and finalization are safe under concurrent requests; stale writes are rejected, never silently overwritten; finalized history cannot be modified by a race.

#### NFR-003 (cont., D30)

> - **Requirement (cont., D30):** Repeating an action after an unclear failure never applies it twice: a repeated save creates no duplicate Contribution, and repeating Archive, Restore, Complete, Reopen or Finalize on an item already in that state succeeds without any further effect. The application never repeats a change on its own; the user sees the current state and decides.

### docs/epics/EPIC-03_Goals_Management.md

#### §1.2 — out of scope

> - Moving a Goal between Projects: not supported in MVP.

#### §2.1 — Goal fields (editable ones and Project)

> | Project | Required on creation; cannot change after creation. Must be an eligible Active Project. |

> | Name | Required; trim leading/trailing whitespace; 2–100 characters after trim. |

> | Description | Optional; maximum 1,000 characters. |

> | Priority | Required: P1, P2 or P3; **no preselected default** in Create Goal. |

> | Deadline | Optional calendar date; past, present and future dates allowed. |

#### §2.1 — Name uniqueness

> **Name uniqueness:** A Goal's normalized name must be unique **within its Project**, ignoring case and leading/trailing whitespace; names of Archived Goals remain reserved (D10). Identical names in different Projects are allowed. The server must enforce this under concurrent requests, not only through frontend validation. The stored form and the comparison key are those of Project names (BRD BR-007, D29; ADR-015): repeated inner spaces stored as one; case, Unicode composition and apostrophe variant ignored; unique index `(project_id, name_key)`; a duplicate is `409 goal_name_taken`.

#### §2.2 item 9

> 9. Completed Goals **can** have Name, Description, Priority and Deadline edited through the dedicated Edit Goal route; this does not unlock progress.

#### §2.3 item 3

> 3. Archived Goals are read-only: no metadata edits, new Contributions, or progress updates.

#### §2.4 — archived parent

> - An archived parent Project prevents editing Goal metadata, adding Contributions, updating progress, completing, reopening or restoring the Goal while the parent remains archived. The child's own status and archive flag are unchanged.

#### §2.4 — Priority and saved plans

> - Goal Priority updates can affect current recommendations but must not rewrite saved Weekly Focus plan versions.

#### GF-04 — Edit Goal Metadata (steps 1, 3, 6)

> 1. Open an eligible Active or Completed Goal and choose Edit.

> 3. Edit Name, Description, Priority and Deadline; show Project as immutable.

> 6. Block editing for archived Goals and Goals in archived Projects.

#### GOAL-AC-09

> - **GOAL-AC-09:** Project is immutable after Goal creation.

#### GOAL-AC-11

> - **GOAL-AC-11:** Frontend validation and backend validation enforce the same field constraints; server remains authoritative.

#### GOAL-AC-20

> - **GOAL-AC-20:** Eligible Active and Completed Goals allow metadata edits to Name, Description, Priority and Deadline.

#### GOAL-AC-21

> - **GOAL-AC-21:** Edit uses `/goals/[id]/edit`; Project is read-only and Progress is not editable on this page.

#### GOAL-AC-29

> - **GOAL-AC-29:** Archived Goals are read-only and block metadata edits, Contributions and progress updates.

#### GOAL-AC-39

> - **GOAL-AC-39:** Every read and mutation is authorized for the correct Workspace; cross-Workspace access is rejected.

#### GOAL-AC-40

> - **GOAL-AC-40:** Backend rejects mutations prohibited by Goal or parent Project state even if a client bypasses UI restrictions.

#### GOAL-AC-41

> - **GOAL-AC-41:** Duplicate submissions and concurrent name collisions do not create duplicate Goals.

#### §7 — conventions

> Workspace scoping, `version` and the list envelope follow ADR-011, ADR-012 and ADR-013.

### docs/adr/ADR-004-shared-validation-vectors.md

#### Decision — location, shape, ownership

> - Location: `packages/shared/src/validation-vectors/<rule-set>.ts`, re-exported only from the
>   subpath `@archipelago/shared/validation-vectors` (not from the main entry).

> - Shape: `export const passwordVectors = { accept: [{ value, note }], reject: [{ value, note }] }`
>   — values and a one-line reason only; no error messages or codes (those differ per side).
>   An accept entry of a normalizing rule may also carry `stored`, the expected stored string; the
>   api and the web tests both assert it (D-02-09: `storedNameVectors`, `descriptionVectors`).

> - Ownership: the **api** story that owns the rule writes the set (at `TEST_FIRST`, as a test
>   fixture with its hash in `tests.md`); the **web** story only imports it. A missing set is an api
>   contract gap (`stage-map.yaml` → `web_depends_on_api`).

### docs/adr/ADR-005-id-strategy.md

#### Consequences — UUID in request DTOs

> - Request DTOs that take an ID validate it as a UUID (`class-validator` `IsUUID`).

### docs/adr/ADR-006-date-time-handling.md

#### Decision — calendar dates

> - **Calendar dates** (a day, e.g. a week's local Monday): PostgreSQL `date`, a `YYYY-MM-DD` string
>   in code and on the wire, never a `Date`.

### docs/adr/ADR-008-api-error-format.md

#### Decision — body

> No `message`, no translated text, no stack trace, no internal detail. The HTTP status keeps its
> meaning.

#### Decision — status → code

> - **Status → typical code:** `400 validation_failed` (with `fieldErrors`), `401` for
>   authentication failures (`invalid_credentials`, `session_invalid`), `403 forbidden`,
>   `404 <resource>_not_found`, `409` for conflicts (`email_already_registered`), `422` for a
>   business rule refusing a valid request, `429 rate_limited`, `500 internal_error`.

#### Decision — validation

> - **Validation:** one global `ValidationPipe` with explicitly configured options (`whitelist`,
>   `forbidNonWhitelisted`, `transform`) and an `exceptionFactory` that turns `class-validator`
>   results into `400 validation_failed` with `fieldErrors` = property → constraint codes in
>   snake_case (`is_email`, `max_length`); nested properties use dot paths.

#### Decision — OpenAPI

> - **OpenAPI:** one `ApiError` schema, referenced by every endpoint's error responses with the
>   codes it can return.

### docs/adr/ADR-011-workspace-scoping.md

#### Decision — resolution

> No endpoint accepts a Workspace ID from the URL, query or
> body.

#### Decision — single resource by ID

> - **A single resource by ID** is loaded by ID, then checked:
>   1. no row → `404 <resource>_not_found`;
>   2. a row of another Workspace → `403 forbidden`, with no detail about the resource;
>   3. otherwise the use case continues.

> A write uses the same load-then-check inside its
> transaction before it changes anything.

#### Decision — tests

> - **Tests.** Every module has an integration or e2e test that reads and mutates each of its
>   resources as a user of another Workspace and expects `403`, and lists them and expects an empty
>   result.

### docs/adr/ADR-012-optimistic-concurrency.md

#### Decision — column, read

> A Goal has one `version` for its metadata, status, archive flag and
> progress.

> - **Read.** Every response DTO of such a resource includes `version`.

#### Decision — write

> - **Write.** A request that changes field values (edit a Project or Goal, update progress, save a
>   plan, autosave a draft) carries the `version` the client read (required integer ≥ 1). The
>   adapter writes with a conditional statement in the use case's transaction —
>   `UPDATE … SET …, version = version + 1 WHERE id = $1 AND version = $2` — and zero rows means the
>   write is stale (api-patterns §1, conditional write).

#### Decision — refusal

> - **Refusal.** A stale write is `409 stale_write` in the ADR-008 format, with no `fieldErrors`
>   and no copy of the current state. The client reads the resource again and shows the conflict.

#### Decision — uniqueness

> - **Uniqueness** races (two creates of the same name) are not this mechanism: the unique index
>   decides, and the loser gets the resource's `409 …_name_taken` code.

### docs/adr/ADR-015-unique-name-comparison.md

#### Decision — stored name

> 1. Unicode normalization **NFC**.
> 2. Every run of whitespace is replaced by one space (U+0020), then the ends are trimmed — so
>    `Health  Plan` is stored as `Health Plan`. _(detail)_ Whitespace is what JavaScript `\s`
>    matches; tabs and line breaks therefore become a space.
> 3. The length rule of the epic (2–100) is checked on the result, in UTF-16 units like every other
>    length bound (api-patterns §7).

#### Decision — comparison key

> The key is never shown and never returned by the API.

#### Decision — database

> - The use case does not check-then-insert: it writes, and a unique violation on that index is the
>   domain error `409 project_name_taken` / `409 goal_name_taken` (ADR-008) with
>   `fieldErrors.name`. This is what makes the rule hold under concurrency (PRJ-AC-038, GOAL-AC-41).
> - Renaming to a name whose key equals the row's own key (a change of case or apostrophe) is
>   allowed.

#### Decision — code

> - One pure function pair (`normalizeName`, `nameKey`) in `apps/api/src/common/`, used by both
>   modules; neither module has its own variant.

### docs/adr/ADR-016-idempotent-mutations.md

#### §1 — Edits

> A repeated edit is handled by ADR-012. If the first attempt was applied, the repeat is
> `409 stale_write`; the client re-reads the resource and sees the change. Nothing is applied twice.

### docs/stories/epic-03/decisions.md

#### D-03-06 — Goal Description normalization

> - **Decision:** (a). The Goal Description follows D-02-07 and D-02-12: trimmed at both ends
>   only; empty or whitespace-only after trim, `null` and absent are stored as `NULL`; ≤1,000
>   UTF-16 units on the trimmed text; a `\p{Cc}` character other than tab, LF or CR is
>   `400 validation_failed`, code `control_characters` on `description`. The api and the web reuse
>   the shared `descriptionVectors` set; no Goal-specific set.

#### D-03-14 — later Goal mutations and the Project lock

> Whether the later Goal
> mutations that depend on the Project's state (BR-011) use the same locking read is asked at
> their own CLARIFICATION.

#### D-03-15 — Goal response shape

> - **Decision:** A Goal in an API response is `{ id, projectId, name (stored form), description:
string | null, priority: "P1"|"P2"|"P3", status: "active"|"completed", archived: boolean,
progress: integer 0–100, deadline: "YYYY-MM-DD" | null, version, createdAt }`. `status` and
>   `archived` are separate fields (epic §2.1); `name_key` is never returned; the shape carries no
>   Project name or Project state, and a read story adds what its screen needs.

#### D-03-16 — Goal Deadline format and vectors

> - **Decision:** The Deadline is absent or `null` (no deadline), or a `YYYY-MM-DD` string that is
>   a real Gregorian date with year `0001`–`9999`; past, today and future are all valid. Anything
>   else (`2026-02-30`, `2026-1-1`, a time part, `""`, `0000-01-01`) is `400 validation_failed` on
>   `deadline`. The rule has a shared vector set `deadlineVectors` (ADR-004): US-03-01-api writes
>   it, the web stories import it.

#### D-03-17 — Goal details shape and which endpoints return it

> - **Decision:** The Goal details shape is the D-03-15 shape unchanged (`projectId` kept) plus
>   `project: { id, name (stored form), archived: boolean }`, read through the `projects` contract.
>   `GET /goals/:id` and every later single-Goal endpoint (Edit, Archive, Restore, Complete,
>   Reopen) return it; Create keeps the base D-03-15 shape as delivered by US-03-01-api.

## Existing code

| What                                                                                                                                                                                                                                                                                                                               | Where                                                                                            | Use                                                                                |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------- |
| `UpdateProject` use case (load-then-check, conditional write, re-read: archived wins over `stale_write`)                                                                                                                                                                                                                           | `apps/api/src/modules/projects/application/update-project.ts`                                    | template for the Goal edit use case                                                |
| `UpdateProjectRequestDto extends CreateProjectRequestDto` + `version` `@IsInt @Min(1) @Max(2147483647)`                                                                                                                                                                                                                            | `projects/presentation/update-project.request.dto.ts`                                            | template; Goal DTO cannot extend `CreateGoalRequestDto` as is (it has `projectId`) |
| `PATCH /projects/:id` (`operationId: updateProject`), error mapping                                                                                                                                                                                                                                                                | `projects/presentation/projects.controller.ts`                                                   | route and OpenAPI precedent                                                        |
| `PrismaProjectRepository.update` — `updateMany({ where: { id, version, archivedAt: null } })`, name-key conflict → `ProjectNameTakenError`                                                                                                                                                                                         | `projects/infrastructure/prisma-project-repository.ts`                                           | template for the adapter                                                           |
| `CreateGoalRequestDto` field rules: `name` (`normalizeName`, `NoControlCharacters`, `MinUtf16Length(2)`, `MaxUtf16Length(100)`), `description` (`trimToNull`, `NoControlCharactersExceptTabAndLineBreaks`, `MaxUtf16Length(1000)`), `priority` (`IsIn(PRIORITIES)`), `deadline` (`IsOptional`, `IsCalendarDate` → `calendar_date`) | `goals/presentation/create-goal.request.dto.ts`, `goal-field.validators.ts`                      | the "rules of US-03-01-api AC-2" (story AC-3); reuse, do not duplicate             |
| `GetGoal` (load by ID → `assertWorkspaceResource('goal')` → `ProjectReferences.summaryOf`)                                                                                                                                                                                                                                         | `goals/application/get-goal.ts`                                                                  | how the details shape is built                                                     |
| `GoalResponseDto`, `GoalDetailsResponseDto.from(GoalDetailsView)`                                                                                                                                                                                                                                                                  | `goals/presentation/goal.response.dto.ts`                                                        | the D-03-17 response                                                               |
| `GoalIdParamDto`                                                                                                                                                                                                                                                                                                                   | `goals/presentation/goal-id.param.dto.ts`                                                        | `:id` validated as UUID                                                            |
| `GoalsController` maps `WorkspaceResourceNotFoundError` → `404 goal_not_found`, `WorkspaceAccessDeniedError` → `403 forbidden`, `GoalProjectArchivedError` → `409 project_archived`, `GoalNameTakenError` → `409 goal_name_taken` + `fieldErrors.name`                                                                             | `goals/presentation/goals.controller.ts`                                                         | add the edit route and its mapping here                                            |
| `GoalRepository` port: `create`, `findById` (no Workspace/archive filter), `list`; **no `update` yet**                                                                                                                                                                                                                             | `goals/application/goal-repository.ts`                                                           | add an update method                                                               |
| `GoalNameTakenError`, `GoalProjectArchivedError`; no `goal_archived` / stale error yet                                                                                                                                                                                                                                             | `goals/domain/errors.ts`                                                                         | add the missing ones                                                               |
| `PrismaGoalRepository`: raw SQL so `deadline` stays a `YYYY-MM-DD` string; `isGoalNameConflict` matches `P2010` on index `goals_project_id_name_key_key`; `updated_at` has `@updatedAt`, which only the typed client sets — a raw `UPDATE` must set it itself                                                                      | `goals/infrastructure/prisma-goal-repository.ts`, `apps/api/prisma/schema.prisma` (`model Goal`) | adapter constraints                                                                |
| `normalizeName`, `nameKey`                                                                                                                                                                                                                                                                                                         | `apps/api/src/common/name.ts`                                                                    | ADR-015                                                                            |
| `ProjectReferences.summaryOf` (no lock), `lockForNewChild` (`FOR SHARE`, 404/403)                                                                                                                                                                                                                                                  | `projects/application/project-references.ts`, exported from `projects/contracts`                 | Project state for BR-011; see Q2                                                   |
| `assertWorkspaceResource`, `CallerWorkspace`                                                                                                                                                                                                                                                                                       | `workspaces/contracts`                                                                           | ADR-011                                                                            |
| Shared vectors `storedNameVectors`, `descriptionVectors`, `deadlineVectors`                                                                                                                                                                                                                                                        | `packages/shared/src/validation-vectors/`                                                        | reuse; no new set (D-03-06, D-03-16)                                               |
| `projects-update.e2e-spec.ts` (unknown keys → `whitelist_validation`, stale, archived, 403/404/401)                                                                                                                                                                                                                                | `apps/api/test/`                                                                                 | e2e precedent; `goals-get.e2e-spec.ts` for the Goal fixtures                       |
| `create-goal.archive-race.int-spec.ts`                                                                                                                                                                                                                                                                                             | `goals/application/`                                                                             | precedent for a Project-archive race test (Q2)                                     |

## Answered by the repository

| #   | Question                                                                                   | Answer                                                                                                                                                                        | Source                                                 |
| --- | ------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| R1  | Route and verb?                                                                            | `PATCH /goals/:id`, `200`, `operationId` `updateGoal`                                                                                                                         | Projects precedent (`PATCH /projects/:id`); pattern 01 |
| R2  | Request shape?                                                                             | Full replacement of the four fields plus `version`: `name`, `priority`, `version` required; `description`, `deadline` optional — absent or `null` clears them (stored `NULL`) | D-03-06, D-03-16; `UpdateProjectRequestDto` precedent  |
| R3  | What does `projectId`, `status`, `progress`, `archived` or any other key in the body give? | `400 validation_failed` with `fieldErrors.<key>: ['whitelist_validation']` (`forbidNonWhitelisted`) — story AC-2                                                              | pattern 07; `projects-update.e2e-spec.ts`              |
| R4  | `version` bounds?                                                                          | `@IsInt @Min(1) @Max(2147483647)`; missing → `400`                                                                                                                            | pattern 01; ADR-012 Write                              |
| R5  | Response?                                                                                  | D-03-17 Goal details shape, `version` + 1                                                                                                                                     | D-03-17, ADR-012                                       |
| R6  | Is the Name pre-checked for uniqueness?                                                    | No: one conditional write; the unique index decides (`409 goal_name_taken`, `fieldErrors.name`); a stale write matches no row so the index cannot fire                        | ADR-015 Database; pattern 01                           |
| R7  | A change of case or apostrophe of the Goal's own Name?                                     | Allowed: its key equals the row's own key                                                                                                                                     | ADR-015 Database                                       |
| R8  | A repeated edit after an unclear failure?                                                  | `409 stale_write`; nothing applied twice                                                                                                                                      | ADR-016 §1                                             |
| R9  | Does an edit increment `version` even if the values are unchanged?                         | Yes, as for Projects (any successful write increments)                                                                                                                        | ADR-012 Write; `PrismaProjectRepository.update`        |
| R10 | Does an edit record Goal lifecycle history?                                                | No: only Complete, Reopen, Archive, Restore are recorded (epic §7), from US-03-07/08                                                                                          | epic §7; D-03-05                                       |
| R11 | Order of checks for 404 / 403                                                              | Load by ID → `404 goal_not_found` / `403 forbidden` (one `warn` from the helper) before any state check or write                                                              | ADR-011; pattern 08                                    |
| R12 | Unauthenticated?                                                                           | `SessionGuard`: `401 session_invalid` / `session_expired`                                                                                                                     | pattern 08                                             |
| R13 | Priority change and Weekly Focus plans?                                                    | Nothing to do: no plan versions exist before EPIC-06                                                                                                                          | epic §2.4                                              |

## Questions for the human

### Q1 [errors] — blocking

- **Question:** When several refusals apply, which code wins? D-02-17 (in pattern 01) already
  settles that an archived state wins over `stale_write`. Open: a Goal that is archived **and**
  whose Project is archived — `goal_archived` or `project_archived`?
- **Why it matters:** the e2e and unit tests assert one code per combination; the web (US-03-06-web)
  shows a different message and next step for each.
- **Recommended:** `project_archived` → `goal_archived` → `stale_write`. BR-011 and GF-08 step 4
  order recovery as "Restore Project, then Restore Goal" (epic §6 row 16 "Restore Project
  first"), so the Project's code names the first thing the user must do; both archived codes win
  over `stale_write` and are answered whatever the `version` (D-02-17 precedent).

### Q2 [concurrency] — blocking

- **Question:** D-03-14 defers to this story whether an edit reads the Project with the same
  `FOR SHARE` locking read as Create. Without it, an edit can commit after a concurrent Archive
  Project committed (BR-011, GOAL-AC-40, NFR-003).
- **Why it matters:** decides the `projects` contract call, an integration race test like
  `create-goal.archive-race.int-spec.ts`, and possibly a renamed or new `ProjectReferences`
  method (`lockForNewChild` is named for a new child) with its module-map line at acceptance.
- **Recommended:** yes — read the Goal's Project `FOR SHARE` through the `projects` contract
  inside the edit's Unit of Work (generalize `lockForNewChild` to a parent-of-child lock, or add
  a sibling method; the plan names it), check `archived` before the conditional write, and prove
  the order with one integration test. Consistent with D-03-14; Archive/Restore/Complete/Reopen
  (US-03-07/08) can reuse it.

## Needs an ADR

None.

## Drift

None.
