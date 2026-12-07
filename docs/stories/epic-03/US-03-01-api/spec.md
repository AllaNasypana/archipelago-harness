---
artifact_type: specification
story: US-03-01-api
layer: api
version: 3
status: APPROVED
updated_at: 2026-12-02T21:33:20Z
produced_by: spec-writer
inputs:
  - { path: docs/stories/epic-03/US-03-01-api/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-01-api/context.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-01-api/clarification.md, version: 1 }
feedback:
  - { at: 2026-12-02T21:25:48Z, from: SPEC_REVIEW, key: changes_required }
  - { at: 2026-12-02T21:32:54Z, from: SPEC_REVIEW, key: changes_required }
risk: high
---

# US-03-01-api — Create a Goal

## Summary

A signed-in user creates a Goal under an Active Project of their Workspace with
`POST /api/v1/goals`. The story adds the `goals` module, the `goals` table, and the first
`projects` contract method, which resolves the parent Project for `goals` and locks it against a
concurrent Archive.

## Acceptance criteria

- **AC-1** Given an Active Project of my Workspace, when I create a Goal with a valid `name` and
  `priority` (`description` and `deadline` optional), then the answer is `201` without
  `Location` (D-02-10). The body is the D-03-15 shape, with `status: "active"`, `archived: false`,
  `progress: 0`, `version: 1`, the stored `name` and that `projectId`, and never `nameKey`. One
  row exists. The Project is fixed from then on: see Domain rules. _(GOAL-AC-01, GOAL-AC-07,
  GOAL-AC-09, epic §2.2 item 1, BR-008, D-03-15, ADR-015)_
- **AC-2** Given a request where any field breaks its rule, then the answer is
  `400 validation_failed` with `fieldErrors` for every failing field, and nothing is created.
  The codes are under Design → Errors. _(GOAL-AC-02, GOAL-AC-04, GOAL-AC-05, GOAL-AC-06,
  GOAL-AC-11, BR-007 D29, D-02-06, D-02-08, ADR-004, ADR-005, epic §3)_
  - `name`: the stored-name rule.
  - `description`: D-03-06 (= D-02-07, D-02-12).
  - `priority`: required, one of `P1`, `P2`, `P3`.
  - `deadline`: absent, `null`, or a real `YYYY-MM-DD` date with a year from `0001` to `9999`,
    past, today or future (D-03-16).
  - `projectId`: a UUID.
  - The request has no unknown fields.
- **AC-3** Given a Goal in the same Project with an equal name key (archived Goals included),
  when I create a Goal, then the answer is `409 goal_name_taken` with `fieldErrors.name`. Names
  that differ only by case, NFC form, whitespace or `'`/`’`/`ʼ` are equal. A repeat submit gets
  the same answer (ADR-016 §2). The same name in another of my Projects is `201`. _(GOAL-AC-03,
  GOAL-AC-41, BR-008, epic §2.1 Name uniqueness, ADR-015)_
- **AC-4** Given two concurrent creates of one name key in one Project, then exactly one is
  `201`, the other is `409 goal_name_taken`, and one row exists. _(GOAL-AC-41, NFR-003, ADR-012
  Uniqueness)_
- **AC-5** Given a refused `projectId`, the refusals apply in the C1 order below, all before any
  insert, and nothing is created. A taken name under an Archived Project is therefore
  `project_archived`. _(GOAL-AC-40, GOAL-AC-44, FR-016, BR-009, epic §2.4, epic §3, ADR-011, C1)_
  1. Not a UUID: `400 validation_failed` with `fieldErrors.projectId`.
  2. Unknown Project: `404 project_not_found`.
  3. Another Workspace's Project: `403 forbidden`, with no detail.
  4. Archived Project: `409 project_archived`, without `fieldErrors`.
- **AC-6** Given an Archive of the same Project running concurrently, then either the create
  commits first and the Archive then archives a Project that has the Goal, or the Archive
  commits first and the create is `409 project_archived` with no Goal row. A Goal is never
  committed under an already Archived Project. _(D-03-14, BR-009, NFR-003, GOAL-AC-40)_
- **AC-7** Given no valid session, then the answer is `401` (`session_invalid` or
  `session_expired`). A created Goal's `workspace_id` is the caller's Workspace, which is also
  the Project's, and no request field can set it. _(GOAL-AC-39, NFR-002, ADR-011 Resolution)_

## Out of scope

- BR-011 (edit, complete, reopen, restore, progress under an Archived Project): no such mutation
  exists yet; each later story's CLARIFICATION decides whether it locks the Project.
- GOAL-AC-09 as a refusal: no endpoint changes a Goal yet; US-03-06-api (edit) must refuse
  `projectId` in its DTO.
- FR-016 preselection by `?projectId=`: web. The api half (eligibility never bypassed) is AC-5.
- Other Goal reads and mutations; the list half of ADR-011 "Tests": later stories.
- Epic §7 lifecycle history: D-03-05, starts with US-03-07-api.
- Composite FK `(project_id, workspace_id)`; any change to an existing table: R7. The use case
  guarantees equality (AC-7).
- Indexes for later reads: the read stories (epic §7 engineering choices).

## Design — api

### Endpoints

`POST /api/v1/goals` (C3): `SessionGuard`, `@CurrentPrincipal()` (pattern 8); `201`
`GoalResponseDto`, no `Location`; operationId `createGoal`.

`GoalsController` (`@ApiTags('goals')`, `@Controller('goals')`) copies the decorators of
`ProjectsController.create`, plus Forbidden and NotFound; each error has `ApiErrorBody` and its codes.

### Request DTO — `CreateGoalRequestDto` (`goals/presentation/`)

- `projectId`: string `uuid`, required. `@IsUUID()`, as `ProjectIdParamDto` (ADR-005, epic §3).
- `name`: string, minLength 2, maxLength 100, required. `@Transform(normalizeName)` on strings,
  then `@IsString`, `@NoControlCharacters` (`identity/contracts`), `@MinUtf16Length(2)`,
  `@MaxUtf16Length(100)`, as `CreateProjectRequestDto.name`.
- `description`: string | null, nullable, maxLength 1000, optional. `@Transform(trimToNull)`,
  `@IsOptional`, `@IsString`, `@NoControlCharactersExceptTabAndLineBreaks`,
  `@MaxUtf16Length(1000)` (D-03-06; no NFC).
- `priority`: `enum PRIORITIES`, required, no default. `@IsIn(PRIORITIES)`; a missing value
  fails `is_in` (D-02-06).
- `deadline`: string `date` | null, nullable, optional. `@IsOptional` (skips only `null` and
  absent, so `""` is validated), `@IsCalendarDate()`.

`@IsCalendarDate()` (`goals/presentation/goal-field.validators.ts`, registered as `calendarDate`,
code `calendar_date`) passes only a string matching the ASCII pattern
`^[0-9]{4}-[0-9]{2}-[0-9]{2}$` with year `0001`–`9999`, month `01`–`12` and a day within the
month under the Gregorian leap rule; pure arithmetic, never `Date` (it rolls `02-30` over).

Unknown fields (`workspaceId`, `status`, `progress`, `archived`, `version`, …) get
`400 validation_failed` with code `whitelist_validation` from the global pipe (pattern 7, R5).

### Response DTO — `GoalResponseDto` (D-03-15; every Goal endpoint)

`{ id (uuid), projectId (uuid), name (stored), description: string|null, priority: "P1"|"P2"|"P3",
status: "active"|"completed", archived: boolean (archived_at IS NOT NULL), progress: integer 0–100,
deadline: "YYYY-MM-DD" (format date)|null, version: integer, createdAt: date-time }`.

Never `nameKey`, `workspaceId`, `archivedAt`, or the Project's name or state.
`GoalResponseDto.from(view: GoalView)` copies the application type; no Prisma type crosses.

### Errors (ADR-008 `ApiError`)

`401` comes first (the guard runs before the pipe); items 2–7 follow C1.

1. `401 session_invalid` / `session_expired`: `SessionGuard` (pattern 8).
2. `400 validation_failed`: a DTO rule fails. `fieldErrors` codes: `is_uuid`, `is_string`,
   `min_length`, `max_length`, `control_characters`, `is_in`, `calendar_date`,
   `whitelist_validation`. A non-object body gets no `fieldErrors`.
3. `404 project_not_found`: `WorkspaceResourceNotFoundError`, no Project row.
4. `403 forbidden`: `WorkspaceAccessDeniedError`, another Workspace's Project (after the
   helper's one `warn`).
5. `409 project_archived`: `GoalProjectArchivedError`; no `fieldErrors`.
6. `409 goal_name_taken`: `GoalNameTakenError` from the unique violation on
   `goals_project_id_name_key_key`, with `fieldErrors: { name: ['goal_name_taken'] }`.
7. `500 internal_error`: `MembershipMissingError` or anything unexpected (pattern 7).

Mapped to `ApiErrorException` only in `goals/presentation/`.

### Authorization

- Workspace from `CallerWorkspace.of(principal.userId, tx)` (ADR-011 Resolution), never the request.
- `projectId` resolved through the `projects` contract with the caller (ADR-011 References);
  404 and 403 before any write (NFR-002, GOAL-AC-44).
- Goal `workspace_id` = caller's `workspaceId` = the Project's after the 403 check (R7).

### Domain rules and module ownership

- A new Goal is `active`, not archived, progress 0, `version` 1 (BR-008, §2.2 item 1): `goals`,
  column defaults; the insert sets no state.
- No new Goal under an Archived Project (BR-009, §2.4): `goals/application`; the contract returns
  `archived`, the use case throws `GoalProjectArchivedError` (`goals/domain/errors.ts`).
- Name unique per Project by its key (BR-008, ADR-015): `goals`, unique index plus violation
  mapping, no pre-check (pattern 6).
- Project fixed after creation (GOAL-AC-09): `goals`, only `create` writes `project_id`.

Use case `CreateGoal` (`goals/application/create-goal.ts`):
`execute({ userId, projectId, name, description: string|null, priority: Priority, deadline: string|null }): Promise<GoalView>`.
One `UnitOfWork.run` (pattern 1):

1. `callerWorkspace.of(userId, tx)`.
2. `projectReferences.lockForNewChild({ projectId, caller: { userId, workspaceId } }, tx)`; throws
   for 404 and 403.
3. If `archived`, throw `GoalProjectArchivedError`.
4. `goals.create({ workspaceId, projectId, name, nameKey: nameKey(name), description, priority, deadline }, tx)`.

Port `GoalRepository` (`goals/application/goal-repository.ts`):
`abstract create(goal: NewGoal, tx: TransactionContext): Promise<GoalView>`; rejects with
`GoalNameTakenError` on a taken `(projectId, nameKey)`. `GoalView` has the response fields, with
`createdAt: Date` and `deadline: string | null`.

### `projects` contract (D-02-02, D-03-14)

- **Class:** `ProjectReferences`, an application service in
  `projects/application/project-references.ts`, re-exported from a new
  `projects/contracts/index.ts`. No repository is exposed (pattern 1).
- **Signature:**
  `lockForNewChild(ref: { projectId: string; caller: { userId: string; workspaceId: string } }, tx: TransactionContext): Promise<{ archived: boolean }>`
- **Behavior:** reads the row by ID only, `FOR SHARE`, in the caller's `tx`; then
  `assertWorkspaceResource({ resourceType: 'project', … })`, errors rethrown unchanged; then
  returns the read model.
- **Port:** new `ProjectRepository.findForShare(id, tx): Promise<{ id; workspaceId; archived: boolean } | null>`.
  Adapter `$queryRaw`, bound parameter:
  `SELECT id::text, workspace_id::text, archived_at IS NOT NULL AS archived FROM app.projects WHERE id = $1::uuid FOR SHARE`.
- **Wiring:** `ProjectsModule` provides `ProjectReferences` from `[ProjectRepository]` and
  exports it. `GoalsModule` imports `ProjectsModule`: `goals` → `projects`, one way (module map).

Archive's `FOR NO KEY UPDATE` conflicts with `FOR SHARE`, so a create and an Archive serialize;
two creates share the lock and the unique index decides (AC-4).

### Shared pieces `goals` cannot import from `projects`

Each moves to `common/`; `projects` repoints its imports, behavior and tests unchanged.

- `NoControlCharactersExceptTabAndLineBreaks` (`projects/presentation/project-field.validators.ts`)
  and `trimToNull` (private in `create-project.request.dto.ts`, now exported) →
  `common/text-fields.ts`: technical helpers with two uses (api AGENTS `common/`).
- `PRIORITIES`, `Priority` (`projects/domain/priority.ts`) and `priorityToColumn` /
  `priorityFromColumn` with their spec (`projects/infrastructure/priority-column*.ts`) →
  `common/priority.ts` (+ spec): D-02-06 is one encoding for Projects and Goals. Only the value
  set and the pure mapping, no rule, no Prisma import.

### Persistence (`app` schema; one new table)

Prisma model `Goal`, `@@map("goals")`:

- `id`: `@id @default(dbgenerated("uuidv7()")) @db.Uuid` (ADR-005).
- `workspace_id`: uuid, FK → `workspaces.id` `ON DELETE RESTRICT` (ADR-011 Ownership column).
- `project_id`: uuid, FK → `projects.id` `ON DELETE RESTRICT`; cross-module FK (pattern 6).
- `name`, `name_key`: `text NOT NULL`, written in one insert (ADR-015).
- `description`: `text NULL`.
- `priority`: `smallint NOT NULL`, hand-added `CHECK (priority BETWEEN 1 AND 3)` (D-02-06).
- `status`: enum `GoalStatus { active completed }` `@@map("goal_status")`,
  `NOT NULL DEFAULT 'active'`.
- `archived_at`: `timestamptz(3) NULL` (as on Projects).
- `progress`: `smallint NOT NULL DEFAULT 0`, hand-added `CHECK (progress BETWEEN 0 AND 100)`.
- `deadline`: `date NULL` (`@db.Date`).
- `version`: `integer NOT NULL DEFAULT 1` (ADR-012).
- `created_at`, `updated_at`: `timestamptz(3)` (as on Projects).

Constraints and migration:

- Unique key `@@unique([projectId, nameKey], map: "goals_project_id_name_key_key")`; it covers
  archived rows (D10).
- `Project.goals` and `Workspace.goals` are schema-only back-relations (pattern 6); no code reads
  them.
- One new migration folder with `CREATE TABLE` and the two `CHECK`s, each with a D-02-06
  comment, as in the projects migration. Separate review (AGENTS §7). Then `prisma:generate`.

**Deadline: a `YYYY-MM-DD` string end to end, never a `Date` (ADR-006 Calendar dates).** Prisma
types `@db.Date` as `DateTime`, so the typed client never writes or selects `deadline`:

- `PrismaGoalRepository.create` is one `$queryRaw` `INSERT … RETURNING` with bound parameters
  only: `${deadline}::date` (`null` stays `NULL`), `::smallint`, `::uuid`. It returns
  `id::text`, `project_id::text`, `status::text`, `archived_at IS NOT NULL AS archived`,
  `to_char(deadline, 'YYYY-MM-DD') AS deadline` and the other columns.
- `to_char`, not `::text`: independent of the session `DateStyle`, and pads year 1 to `0001`.
- Unique violation: a raw query reports it as `P2010`, not `P2002` (Prisma 7.10.1; only the
  typed client gives `P2002`), so `isNameKeyConflict` does not fit. It is `GoalNameTakenError`
  only when `meta.driverAdapterError.cause.kind === 'UniqueConstraintViolation'` and
  `cause.constraint.index === 'goals_project_id_name_key_key'`; any other `P2010` (CHECK, FK) is
  rethrown → `500`. The AC-3/AC-4 int tests pin it.

### Side effects and logging

No outbox event, no email. The only log is the helper's `warn` on `403`. Names, descriptions,
deadlines and the request body are never logged (ADR-007, R16).

### Shared vectors (ADR-004)

- `storedNameVectors` (BR-007 D29, ADR-015, D-02-08): reused; the goals DTO spec iterates it and
  asserts `stored` (D-02-09).
- `descriptionVectors` (D-03-06): reused; asserts `stored` the same way.
- `deadlineVectors` (D-03-16): **new**, written at TEST_FIRST in
  `packages/shared/src/validation-vectors/deadline.ts`, re-exported from the index with a
  rule-ID comment; plain `Vector` entries, no `stored`.
  - **Accept:** `2026-06-15`, `1999-12-31` (ordinary, past); `0001-01-01`, `9999-12-31`
    (bounds); `2028-02-29`, `2000-02-29` (leap days); `2026-01-31` (month end).
  - **Reject:** `""`; `0000-01-01`, `2027-02-29`, `1900-02-29`, `2026-02-30`, `2026-04-31`,
    `2026-13-01`, `2026-00-10`, `2026-01-00` (impossible); `2026-1-1`, `26-01-01`, `20260101`,
    `2026/01/01`, `2026-01-01T00:00:00Z`, `2026-01-01 ` (trailing space), `+02026-01-01`
    (format); `２０２６-01-01` (full-width), `٢٠٢٦-01-01` (Arabic-Indic).

`null` and an absent `deadline` are tested in e2e only.

### Test levels the plan maps (pattern 3)

- AC-1, 2, 3, 5, 7 — e2e `test/goals-create.e2e-spec.ts`: every status, code and `fieldErrors`;
  unknown fields; no row after a refusal; no `nameKey` in the answer.
- AC-2 — unit: the DTO spec iterates the three vector sets; a spec for `IsCalendarDate`.
- AC-3, 4 — int `create-goal.int-spec.ts`: a taken key through the raw insert (`P2010`) gives
  `GoalNameTakenError`; concurrent creates leave one row.
- AC-5 — unit `create-goal.spec.ts`: C1 order with fakes; `create` is not called on a refusal.
- AC-5, 7 — int: a cross-Workspace `projectId` gives `403` and creates nothing (ADR-011 Tests).
- AC-6 — int, two connections, both orders, as in
  `identity/infrastructure/prisma-account-repository.int-spec.ts` (raw `pg` holder; poll
  `pg_stat_activity` for `wait_event_type = 'Lock'`):
  - **(a) create first:** the holder holds `SELECT … FOR SHARE` on the Project; the real
    `ArchiveProject` is shown waiting; the holder commits; the Archive succeeds.
  - **(b) Archive first:** the holder holds an uncommitted
    `UPDATE app.projects SET archived_at = now(), version = version + 1`; the real `CreateGoal`
    is shown waiting; the holder commits; the create rejects with `GoalProjectArchivedError`
    and no `goals` row exists for the Project.
- Contract — int: `findForShare`; deadline round-trip through the real adapter: `0001-01-01`,
  `9999-12-31`, `2028-02-29` and `null` come back unchanged with `process.env.TZ` set to
  `Pacific/Kiritimati` (+14) and to `Pacific/Pago_Pago` (−11), restored afterwards; `openapi.e2e-spec.ts` passes after `packages/api-client` is regenerated.

## Open points

- **Test cleanup.** `test/support/identity-fixtures.ts` must delete `app.goals` by Workspace
  (`tableExists` guard) before `app.projects` (`RESTRICT` FKs); a plan Change.
- **Wiring.** `GoalsModule` joins `AppModule`; providers use `provide(...)` like `ProjectsModule`.
- **Promote candidate** (pattern 6, at HUMAN_ACCEPTANCE): the first `date` column, written with
  `::date` and read with `to_char(…, 'YYYY-MM-DD')` in raw SQL, never the typed client; a
  raw-SQL unique violation is `P2010`, detected by `cause.kind` plus `cause.constraint.index`
  (pattern 6's P2002 line is the typed client only).

## Feedback addressed

- **F6:** Persistence → Deadline, last bullet: `P2010`, detection by `cause.kind` +
  `cause.constraint.index`, other `P2010` → `500`; Promote candidate gains the variant.
- **F7:** Errors: `401` first; C1 orders items 2–7.
