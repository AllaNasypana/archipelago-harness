---
artifact_type: implementation_plan
story: US-04-04-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-08T21:42:21Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-04/US-04-04-api/story.md, version: 5 }
  - { path: docs/stories/epic-04/US-04-04-api/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-04-api/spec.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-04-api/spec-review.md, version: 1 }
---

# US-04-04-api — Implementation plan

## Approach

The empty `contributions` module gets one use case, `CreateContribution`. It opens one Unit of
Work, resolves the Workspace with `CallerWorkspace` and hands the work to `ContributionGate`
(D-04-12 item 3), which runs spec → Gate steps 1–4 in the given `tx`. Every lock and lifecycle
check already exists in the `weeks` and `goals` contracts; this story adds the future-date rule,
the table, a raw-SQL insert and the HTTP mapping. The gate is the only shared piece; Edit and
Delete are its further callers.

## Changes

Order: domain → application → persistence → infrastructure → presentation → wiring. Paths are
under `apps/api/` unless stated; `<m>` = `src/modules/contributions`.

<!-- prettier-ignore -->
| # | File (create / modify) | What and why | AC |
| --- | --- | --- | --- |
| 1 | `<m>/domain/errors.ts` (create) | `class ContributionDateInFutureError extends Error` (spec → Domain rules). | 4 |
| 2 | `<m>/domain/contribution-date.ts` (create) | `isAfterToday(date: string, today: string): boolean`. It compares the `YYYY-MM-DD` strings and does no tz arithmetic (ADR-017). | 2, 4 |
| 3 | `<m>/application/contribution-repository.ts` (create) | Port `abstract class ContributionRepository { create(input: NewContribution, tx: TransactionContext): Promise<StoredContribution> }`. `NewContribution = { workspaceId, goalId, date, durationMinutes, note: string \| null, requestId }`. `StoredContribution = { id, goalId, date, durationMinutes, note, version }`. | 1 |
| 4 | `<m>/application/contribution-gate.ts` (create) | `class ContributionGate(weekCalendar: WeekCalendar, weekLock: WeekLock, goalReferences: GoalReferences)`. `run<T>(input, write: (goal: GoalRef) => Promise<T>, tx): Promise<T>`, with the signature and steps 1–4 of spec → Gate in that order. It catches nothing (pattern 01). | 2, 4–7 |
| 5 | `<m>/application/create-contribution.ts` (create) | `class CreateContribution(unitOfWork, callerWorkspace: CallerWorkspace, gate: ContributionGate, contributions: ContributionRepository)`. `execute(command: { userId, goalId, date, durationMinutes, note: string \| null, requestId }): Promise<ContributionView>` runs one `run` and calls the gate with `{ date, weekDates: [date], goalState: 'new' }`. `ContributionView = StoredContribution & { projectId }`, with `projectId` taken from `GoalRef`. It logs nothing (ADR-007). | 1, 2 |
| 6 | `prisma/schema.prisma` (modify) | Adds `model Contribution` → `contributions` with the columns of spec → Persistence, using `@@map`/`@map`. `date` is `@db.Date`. `updatedAt` is `@default(now()) @updatedAt`, as on `Goal`, because the insert is raw SQL. `goal` is `@relation(fields: [goalId, workspaceId], references: [id, workspaceId], onDelete: Restrict)`. `workspace` is `onDelete: Restrict`. `@@unique([workspaceId, requestId], map: "contributions_workspace_id_request_id_key")`. Doc comment: owner, raw-only `date`, CHECK in the migration. `Workspace.contributions` and `Goal.contributions` are schema-only back-relations. | 1, 3 |
| 7 | `prisma/migrations/<ts>_add_contributions/migration.sql` (create) | Generated with `--create-only`, then a hand-added `contributions_duration_minutes_check CHECK (duration_minutes BETWEEN 1 AND 1440)`, as the weeks Monday CHECK was added. See Migration. | 1, 3 |
| 8 | Prisma client (regenerate) | `pnpm --filter @archipelago/api prisma:generate` | — |
| 9 | `<m>/infrastructure/prisma-contribution-repository.ts` (create) | `PrismaContributionRepository extends ContributionRepository`. One `$queryRaw` `INSERT … ${date}::date … RETURNING` id, goal_id, `to_char(date,'YYYY-MM-DD')`, duration_minutes, note, version. No catch: a `P2010` on the `request_id` index goes out unchanged (C3, pattern 06). | 1 |
| 10 | `<m>/presentation/create-contribution.request.dto.ts` (create) | `CreateContributionRequestDto`, as in spec → Request DTO. | 3 |
| 11 | `<m>/presentation/contribution.response.dto.ts` (create) | `ContributionResponseDto`, as in spec → Response DTO. `static from(view: ContributionView): ContributionResponseDto` copies exactly those seven fields. | 1 |
| 12 | `<m>/presentation/contributions.controller.ts` (create) | `@ApiTags('contributions') @Controller('contributions')`. `@Post() @UseGuards(SessionGuard)`, `operationId: createContribution`, answering `201` with `ContributionResponseDto`. `ApiError` responses for 400/401/403/404/409/422, each listing its codes (spec → Errors). A private `toApiError(error: unknown): never` holds the table of spec → Errors and rethrows anything else; Edit and Delete reuse it. | 1, 3–6 |
| 13 | `<m>/contributions.module.ts` (create) | Imports `DatabaseModule`, `IdentityModule`, `WorkspacesModule`, `WeeksModule`, `GoalsModule`. Provides `ContributionRepository` → `PrismaContributionRepository`, `provide(ContributionGate, [WeekCalendar, WeekLock, GoalReferences])`, `provide(CreateContribution, [UnitOfWork, CallerWorkspace, ContributionGate, ContributionRepository])`. No exports. | all |
| 14 | `src/app.module.ts` (modify) | Adds `ContributionsModule` after `WeeksModule`. | all |
| 15 | `<m>/{application,domain,infrastructure,presentation}/.gitkeep` (delete) | These folders now hold code. `contracts/.gitkeep` stays (owner's standing rule; precedent US-03-01-api). | — |
| 16 | `packages/api-client/openapi.json`, `packages/api-client/src/generated` (regenerate) | `pnpm --filter @archipelago/api openapi:generate`. Never edited by hand. | 1, 3 |

Test support, written by TEST_FIRST and named by the matrix:

<!-- prettier-ignore -->
| # | File | What |
| --- | --- | --- |
| T1 | `packages/shared/src/validation-vectors/contribution.ts` (create), `index.ts` (modify) | `contributionVectors = { durationMinutes, note }`, with the values of spec → Shared vectors. `durationMinutes` uses a numeric set type `{ value: number; note }` declared in this file. `note` is a `NormalizedVectorSet`. Each set has a rule-ID comment (ADR-004). |
| T2 | `test/support/contribution-fixtures.ts` (create) | `contributionRowsOf(workspaceId)` returns the rows with `to_char(date,'YYYY-MM-DD')` and `request_id::text`, or `[]` while the table does not exist (`tableExists`). |
| T3 | `test/support/contributions-test-module.ts` (create) | `compileContributionsTestModule({ clock? })` takes `compileGoalsTestModule` and adds `PrismaWeekRepository` → `WeekLock`, `ContributionGate`, `PrismaContributionRepository` and `CreateContribution`, wired by hand (as `goals-test-module.ts`). |
| T4 | `test/support/identity-fixtures.ts` (modify, setup only) | In `cleanIdentity()`, delete `app.contributions WHERE workspace_id = ANY(...)` before `goal_transitions` and `goals`, guarded by `tableExists('contributions')`. Otherwise the RESTRICT FKs fail every cleanup (pattern 03). |

## Impact

- **`weeks` and `goals` are not changed.** They are used only through `contracts/`, and the
  signatures of `GoalReferences`, `WeekLock` and `WeekCalendar` stay as they are.
- **`WeekFinalizedError`** is not an `Error` subclass. The mapper matches it with `instanceof`,
  like the other errors.
- **Prisma:** `Workspace` and `Goal` each gain a schema-only back-relation (pattern 06). No code
  in `goals` or `workspaces` reads it.
- **Existing tests:** I searched for tests that list tables, paths or tags
  (`information_schema`, `document.paths`). None needs a new expectation, because the path-wide
  checks in `openapi.e2e-spec.ts` cover only the test, projects and goals prefixes. So there is
  no `update` row. T4 changes setup only.
- **A duplicate `requestId`** answers `500` until US-04-16-api (C3). It is neither tested nor
  documented.
- **Promote at HUMAN_ACCEPTANCE**, not at this stage: the module map marks `contributions`
  delivered, adds its dependency line, and names `ContributionGate` as the lock-check-write entry
  for Edit and Delete (spec → Open points).
- **Spec-review findings:**
  - **F1:** the DTO test runs `deadlineVectors` against `date`. No new set.
  - **F2:** the gate unit test covers `existing`, `date: null` and two week dates now.
  - **F3:** spec AC-2 has four separate matrix rows (2a–2d).

## Patterns

<!-- prettier-ignore -->
| § | Topic | How the plan follows it (Changes #) |
| --- | --- | --- |
| 1 | Unit of Work | One `UnitOfWork.run`. `tx` is passed explicitly to each contract call and to the adapter, with no catch or wrap. `assertOpen` is called once, before Project, Goal and the module's own row (ADR-014 lock order): #4, #5 |
| 3 | Tests | Unit `*.spec.ts` with fakes. `*.int-spec.ts` with the real adapter for persistence and races. HTTP in `test/*.e2e-spec.ts`. The DTO test iterates the shared sets, so `shared build` runs first. `cleanIdentity` removes every row (T4): #9, #10, T1–T4 |
| 4 | Conventions | ADR-005/006/007/008/011/012/016 §3/017 as cited in the rows: #2, #4–7, #12 |
| 6 | Persistence, logging | `@@map`/`@map`. A raw-only `date` (`::date` in, `to_char` out). A cross-module FK `ON DELETE RESTRICT` with schema-only back-relations. `P2010` is rethrown (C3). No log call: #6, #7, #9 |
| 7 | HTTP, errors | `IsCalendarDate`, `MaxUtf16Length`, `trimToNull` and `NoControlCharactersExceptTabAndLineBreaks` are reused from `src/common/`. `@IsInt` without conversion. Domain errors become `ApiErrorException` in `presentation/`. OpenAPI is regenerated and the drift test runs: #10, #12, #16 |
| 8 | Authentication | `SessionGuard` and `@CurrentPrincipal()` come from `identity/contracts`. `CallerWorkspace.of` runs inside the UoW. The Goal reference goes through the owner's locking contract (`lockForNew`), so 404/403 and the `warn` come from `assertWorkspaceResource`: #5, #12, #13 |

**Backend rules:** `contributions` imports only the `contracts/` of `identity`, `workspaces`,
`weeks` and `goals`, plus their module classes in #13. Nothing imports `contributions`, and the
domain has no NestJS or Prisma import.

**Reused, not rebuilt:**

- `src/common/` already has every helper this story needs.
- Existing test fixtures: `FakeClock`, `createUserWithWorkspace`, `insertProject`, `insertGoal`,
  `insertGoalTransition`, `insertWeek`, `weekRowsOf`, `weekCaller`, `waitsForLock`,
  `goal-references-fakes`, `week-use-case-fakes`.
- Only T2–T4 are new.

## Migration (api `app`)

- **Create it:** run
  `pnpm --filter @archipelago/api exec prisma migrate dev --create-only --name add_contributions`
  against the dev database. Then add the CHECK by hand.
- **What it contains:**
  - `CREATE TABLE contributions`
  - the unique index `contributions_workspace_id_request_id_key`
  - an FK to `workspaces`, and the composite FK `(goal_id, workspace_id)` →
    `goals(id, workspace_id)`, both `ON DELETE RESTRICT`. The target index
    `goals_id_workspace_id_key` exists already.
- **Data effect:** one new, empty table. No backfill, nothing destructive.
- **Applying it:** `prisma migrate dev` locally. The vitest `globalSetup` migrates the test
  database. Nothing is reset.

## Decisions

No library or convention is introduced. Each choice follows existing precedent:

- **The gate** is a plain application class wired with `provide()`. It stays in `application/`,
  not `contracts/`, because no other module consumes it (spec).
- **The error mapping** is a private controller method. It is the one place for Create, Edit and
  Delete (D-04-20).
- **The numeric vector type** is local to `contribution.ts`. It moves only when a second numeric
  set needs it.

## AC → test matrix

Unit and int paths are under `apps/api/src/modules/contributions/`; e2e under `apps/api/test/`.

<!-- prettier-ignore -->
| AC | Test level | Test file | Cases (incl. boundaries) |
| --- | --- | --- | --- |
| 2, 4 | unit | `domain/contribution-date.spec.ts` | Today is not after itself. Yesterday → false. Tomorrow → true. Year boundary (`2026-12-31` / `2027-01-01`). `0001-01-01` → false. |
| 2, 4–6 | unit | `application/contribution-gate.spec.ts` | Call order is `today` → `weekOf` → `assertOpen` → `lockForNew` → `write`. A future date throws before `weekOf` and `assertOpen`, and `write` is not called. `WeekFinalizedError` → no `lockForNew`, no `write`. Each Goal error is propagated unchanged, with no `write`. `write` receives the `GoalRef`. The same `tx` is used throughout. F2: `'existing'` → `lockForExisting` and never `lockForNew`; `date: null` → `today` is not called; two dates in two weeks → one `assertOpen` with both Mondays. |
| 1 | unit | `application/create-contribution.spec.ts` | One UoW. Workspace from `CallerWorkspace`. The gate input is `{ date, weekDates: [date], goalState: 'new', caller }`. The repo gets `goalRef.goalId`, the note as given and `requestId`. The view's `projectId` comes from `GoalRef`. |
| 3 | unit | `presentation/create-contribution.request.dto.spec.ts` | Iterates `contributionVectors.durationMinutes` and `.note` (asserting `stored`). F1: `deadlineVectors` on `date`. Transport cases: `"60"` and `null` duration → `is_int`. Each required field absent. `goalId` / `requestId` not a UUID → `is_uuid`. Note `null` or absent → `null`. `projectId`, `version`, `workspaceId` → `whitelist_validation`. |
| 3 | unit (fixture) | `packages/shared/src/validation-vectors/contribution.ts` (T1) | The two sets, written at TEST_FIRST with their hash in `tests.md`. |
| 1, 3 | integration | `infrastructure/prisma-contribution-repository.int-spec.ts` | Raw `date` round trip as `YYYY-MM-DD`. `version` 1. `request_id` stored. `note` null. The CHECK refuses 0 and 1441. The composite FK refuses a Goal of another Workspace. The unique index exists (a second identical `(workspace, request_id)` fails; no HTTP behaviour asserted, C3). |
| 7 | integration | `application/create-contribution.race.int-spec.ts` | (a) A holder takes `FOR UPDATE` on an open `insertWeek` row, finalizes and commits. Create waits (`waitsForLock`), then rejects with `WeekFinalizedError`; no row. (b) A holder archives the Project, then in a separate case the Goal, uncommitted. Create waits, then gets `GoalProjectArchivedError` / `GoalArchivedError`; no row. (c) `insertWeek` the open row first (a committed row the holder can see), then the gate runs with a `write` paused on a test promise. The holder's `FOR UPDATE` on the week waits until Create commits, and then the row exists. |
| 1 | e2e | `contributions-create.e2e-spec.ts` | `201` with exactly the seven keys, `version: 1` and no `requestId`. The row stores `request_id` and the Workspace. Note `' Note '` → `'Note'`. Blank, `null` and absent → `null`. Duration 1 and 1440. |
| 2a | e2e | same | Same Goal and day twice with different `requestId` → two `201`, two rows. |
| 2b | e2e | same | `weekCaller` with `Pacific/Auckland`. `FakeClock` is late on the UTC day, so the local date is the next day. That local date → `201`. Local date + 1 → `422 date_in_future`. |
| 2c | e2e | same | A date before the Goal's `createdAt` (`insertGoal` with a later `createdAt`) → `201`. |
| 2d | e2e | same | `1999-12-27`, before the first timezone entry `2000-01-03` → `201`. |
| 3 | e2e | same | Each refusal of spec AC-3 → `400 validation_failed`, `fieldErrors` naming the field, no row. Cases: each required field missing, 0, 1441, `1.5`, `"60"`, 501 units after trim, `\u0000`, `2026-02-30`, `2026-3-1`, non-UUID ids, `projectId` in the body. |
| 4 | e2e | same | Tomorrow → `422 date_in_future` without `fieldErrors`, no row, and `weekRowsOf` has no row for that week. Tomorrow with an unknown Goal, and with a foreign Goal → still `422`. |
| 5 | e2e | same | A week seeded finalized with `insertWeek(…, true)` → `409 week_finalized`, no row. The same week with an unknown, a foreign or an archived Goal → still `409 week_finalized`. |
| 6 | e2e | same | `409 project_archived`, `409 goal_archived`, and `409 goal_completed` for a Goal that was Active on the date. Project and Goal both archived → `project_archived` (order). `422 goal_not_active_on_date`: a Goal Active now whose `archived` → `restored` transitions (`insertGoalTransition`) span the whole date, on/after `createdAt`. Unknown → `404 goal_not_found`. Another Workspace's Goal → `403 forbidden` (the ADR-011 test). No session → `401`. No row in any case. |
| 1, 3 | e2e (new case) | `openapi.e2e-spec.ts` | `POST /api/v1/contributions`: `createContribution`, tag `contributions`, `bearer` security. `201` → `ContributionResponseDto` with no `requestId` property. `ApiError` on 400/401/403/404/409/422. The request requires the 4 fields other than `note`. `note` is nullable with `maxLength` 500. Duration has `minimum` 1 and `maximum` 1440. No drift after `openapi:generate`. |

## Checks

Beyond the baseline (`pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm format:check`), run
these in order:

1. `pnpm --filter @archipelago/shared build` (the package has no `test` script).
2. `pnpm --filter @archipelago/api prisma:generate`, then
   `pnpm --filter @archipelago/api exec prisma migrate status`. It must show
   `add_contributions` applied.
3. `pnpm db:up`, then `pnpm --filter @archipelago/api test:int`, then
   `pnpm --filter @archipelago/api test:e2e`. Run them one after the other, not in parallel.
4. `pnpm --filter @archipelago/api openapi:generate`. Afterwards `git status` must show no
   further change in `packages/api-client`.
5. `pnpm build`.
