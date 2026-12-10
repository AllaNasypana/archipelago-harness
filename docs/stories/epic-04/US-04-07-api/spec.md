---
artifact_type: specification
story: US-04-07-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-12-10T16:59:53Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-04/US-04-07-api/story.md, version: 3 }
  - { path: docs/stories/epic-04/US-04-07-api/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-07-api/clarification.md, version: 1 }
feedback:
  - { at: 2026-12-10T16:59:30Z, from: SPEC_REVIEW, key: changes_required }
---

# US-04-07-api — Edit a Contribution

## Summary

`PATCH /api/v1/contributions/:id` lets a signed-in user change the date, duration or note of a
Contribution of their Workspace, conditional on the `version` they read. One transaction locks the
week of the stored date and the week of the new date (ascending), re-checks the Goal and Project
through `ContributionGate` (D-04-12), and writes with a conditional update. Any refusal leaves the
stored row unchanged. The Goal is immutable. Risk stays `normal` (D-04-12): no `high_when` rule is
newly met, the cross-module transaction is Create's.

## Acceptance criteria

- **AC-1** Given my Contribution in an open week, its Goal and Project not archived, and the
  `version` I read, when I send valid `date`, `durationMinutes`, `note`, then `200` with the new
  values, `version` + 1, unchanged `id`, `goalId`, `projectId`. A Completed Goal does not block it.
  Unchanged values are still written (version + 1). A `goalId` or `requestId` in the body is
  `400 validation_failed`, so the Goal cannot change. _(FR-024, CON-AC-24, CON-AC-25, BR-014 D24,
  D-04-03)_
- **AC-2** Given a new date in another week, when either the week of the stored date or the week of
  the new date is finalized, then `409 week_finalized` and the stored row is unchanged. Both weeks
  open → the edit succeeds. Same week → one lock. _(BR-015, CON-AC-19, CON-AC-20, ADR-014)_
- **AC-3** Given a date after today (D-04-14), then `422 date_in_future`. Given a date on/after the
  Goal's creation day on which the Goal was not active, then `422 goal_not_active_on_date`; a date
  before the creation day is accepted (pre-creation exception, no lower bound, D-04-21). Given
  `durationMinutes` outside 1–1440 or not an integer, or a `note` over 500 UTF-16 units after trim
  or with control characters, then `400 validation_failed` with `fieldErrors`. Likewise
  `400 validation_failed` for `version` missing, 0, not an integer or above 2147483647, a `date`
  missing or not a valid `YYYY-MM-DD` calendar date, and a non-UUID `:id` (ADR-005). A blank note
  is stored `null`; an absent or `null` note clears it (D-04-22). Nothing changes on any refusal.
  _(BR-012, BR-013, BR-014, CON-AC-04, 05, 07, D-04-21, D-04-22, D-04-23, ADR-012)_
- **AC-4** Given a stale `version` (and no other refusal), then `409 stale_write` with no
  `fieldErrors` and no change. Given the Contribution's Goal or Project is archived, then
  `409 goal_archived` / `409 project_archived`; given its stored week is finalized,
  `409 week_finalized`. Restoring the Goal or Project never unlocks a finalized week's
  Contribution (the week stays finalized). A finalize racing the edit cannot alter finalized
  history. _(NFR-003, ADR-012, CON-AC-18, CON-AC-26, CON-AC-28, CON-AC-41, BR-009, BR-011, BR-015)_
- **AC-5** Given a Contribution of another Workspace, then `403 forbidden` (one `warn` log with
  `userId`, `contribution`, ID, ADR-011); an unknown ID, or one deleted before the conditional write
  matches, `404 contribution_not_found`; no valid session `401`. When several refusals hold, the
  answer is the first of: `400 validation_failed` → `404`/`403` → `422 date_in_future` →
  `409 week_finalized` → `409 project_archived` → `409 goal_archived` →
  `422 goal_not_active_on_date` → `409 stale_write` (D-04-30). The week locks (ascending) and the
  Goal check run in the edit's transaction. _(NFR-002, ADR-011, CON-AC-40, CON-AC-41, D-04-30)_

## Out of scope

- Moving a Contribution to another Goal (epic §1; `goalId` is `400`, AC-1).
- Daily-total > 24 h warning (web, US-04-18-web, BR-012; the api never refuses it, R11).
- Progress Events and Goal `version` untouched: proven by US-04-17-api (D-04-10); no aggregates are
  stored, totals are read-time (module map).
- Idempotency key for Edit: `version` covers a repeat, a repeated applied edit is `409 stale_write`
  (ADR-016 §1, NFR-003 D30).
- Delete (US-04-08-api), web dialog (US-04-13-web). BR-018 (week boundaries, timezone) is met
  through `WeekCalendar` in the gate, with no new rule here; BR-009 and BR-011 are in scope and
  covered by AC-4 through the gate's `lockForExisting`.
- No migration (columns `version`, `updated_at` exist).

## Design — api

### Endpoints

| Method / path                     | Auth                 | Success | operationId          |
| --------------------------------- | -------------------- | ------- | -------------------- |
| `PATCH /api/v1/contributions/:id` | `SessionGuard` (401) | `200`   | `updateContribution` |

`:id` validated by `ContributionIdParamDto` (`@IsUUID()`, ADR-005), in `presentation/`, as
`GoalIdParamDto`. The route is declared in `ContributionsController`, which gets `UpdateContribution`
injected. `@ApiOkResponse`, `@ApiBadRequestResponse`, `@ApiUnauthorizedResponse`,
`@ApiForbiddenResponse`, `@ApiNotFoundResponse`, `@ApiConflictResponse`,
`@ApiUnprocessableEntityResponse` list the codes of Errors.

### Request DTO — `UpdateContributionRequestDto`

`PickType(CreateContributionRequestDto, ['date', 'durationMinutes', 'note'])` plus `version`; the
field rules are Create's, no new vector set.

| Field             | Type           | Rules                                                                                    |
| ----------------- | -------------- | ---------------------------------------------------------------------------------------- |
| `date`            | `YYYY-MM-DD`   | required, `@IsCalendarDate()`; "not after today" is the use case's                       |
| `durationMinutes` | integer        | required, `@IsInt @Min(1) @Max(1440)`                                                    |
| `note`            | string \| null | optional; `trimToNull`, no control chars except tab/LF/CR, `MaxUtf16Length(500)`, no NFC |
| `version`         | integer        | required, `@IsInt @Min(1) @Max(2147483647)` (pattern 01)                                 |

`forbidNonWhitelisted` makes `goalId` and `requestId` `400` (R2). The body is the full editable
state (R1).

### Response DTO

`ContributionResponseDto.from(view)` as Create: `id, goalId, projectId, date, durationMinutes, note,
version`. `projectId` comes from the `GoalRef` the gate passes to `write`.

### Errors (ADR-008 format; `toApiError` shared with Create)

| Status | Code                                  | When                                                                 |
| ------ | ------------------------------------- | -------------------------------------------------------------------- |
| 400    | `validation_failed`                   | DTO rule, unknown key, bad `:id` (with `fieldErrors`)                |
| 401    | `session_invalid` / `session_expired` | no valid session (SessionGuard)                                      |
| 404    | `contribution_not_found`              | no row by ID; or the write matched 0 rows and the re-read finds none |
| 403    | `forbidden`                           | Contribution of another Workspace                                    |
| 422    | `date_in_future`                      | new date after today                                                 |
| 409    | `week_finalized`                      | either week finalized                                                |
| 409    | `project_archived`                    | Project archived                                                     |
| 409    | `goal_archived`                       | Goal archived                                                        |
| 422    | `goal_not_active_on_date`             | on/after Goal creation, Goal not active that day                     |
| 409    | `stale_write`                         | write matched 0 rows, re-read finds the row (no `fieldErrors`)       |

`409 goal_completed` is never raised (`lockForExisting` skips it, D-04-20). `toApiError` branches
on `WorkspaceResourceNotFoundError.resourceType`: `'contribution'` → `contribution_not_found`,
otherwise `goal_not_found`. `StaleContributionWriteError` (domain, `domain/errors.ts`) → `409
stale_write`.

### Authorization

Session required. Workspace from `CallerWorkspace.of(userId, tx)` (ADR-011); no Workspace ID in the
request. The Contribution is loaded by ID without a Workspace filter and checked with
`assertWorkspaceResource({ resourceType: 'contribution', ... })`: no row `404`, another Workspace
`403` (ADR-011). `WorkspaceResourceType` becomes `'project' | 'goal' | 'contribution'` (pattern 08).
The stored row's Goal always belongs to the Workspace (composite FK, R9), so the gate's own Goal
`404`/`403` is unreachable.

### Use case — `UpdateContribution` (`application/update-contribution.ts`)

`execute(command: { userId; contributionId; date; durationMinutes; note: string | null; version }):
Promise<ContributionView>`, one `UnitOfWork.run`:

1. `CallerWorkspace.of` → `caller`.
2. `contributions.findById(id, tx)` → load-then-check (`404`/`403`); nothing locked yet.
3. `gate.run({ caller, goalId: stored.goalId, date: command.date, weekDates: [stored.date,
command.date], goalState: 'existing' }, write, tx)`: future date → both weeks `assertOpen`
   (ascending, deduplicated by `WeekLock`) → `lockForExisting`.
4. `write(goal)`: `contributions.update(...)`, conditional on `id AND workspace_id AND version =
command.version AND date = stored.date`. Row back → return it with `projectId: goal.projectId`.
5. 0 rows → re-read in the same `tx` (`findById`): none → `WorkspaceResourceNotFoundError('contribution')`;
   a row → `StaleContributionWriteError` (D-04-30). Both abort the transaction; no retry.

The stored date is read without a lock, before the week locks; the weeks locked are those of
`stored.date` and `command.date`. The write matches only a row whose date is still `stored.date`,
so it can only move a row out of the week this transaction locked, whatever `version` the client
sent: a concurrent edit that moved the row elsewhere (even when a made-up `version` equals the
moved row's) makes the write match nothing → `409 stale_write`, nothing written. A row moved away
and back to `stored.date` sits in a locked week, so writing it is safe. A concurrent finalize
waits on the `FOR SHARE` lock (ADR-014) and a later edit sees `week_finalized` (CON-AC-41).

The order of D-04-30 follows from the call order (400 pipe, load-check, gate, write); the gate
already yields future → week → Project → Goal → historical. `stale_write` is last by construction.

### Domain rules

| Rule                                                  | Owner                                         |
| ----------------------------------------------------- | --------------------------------------------- |
| Field rules BR-012, D-04-22                           | `contributions` DTO (Create's, reused)        |
| Not in the future BR-013, D-04-14                     | `contributions` (`isAfterToday`, in the gate) |
| Week lock, both weeks BR-015                          | `weeks` `WeekLock` via the gate               |
| Goal/Project eligibility BR-014, D23, D24, BR-009/011 | `goals` `lockForExisting` via the gate        |
| Optimistic concurrency NFR-003, ADR-012               | `contributions` repository + use case         |

No cross-module import beyond contracts; `goalId` of the stored row is passed to the gate, never
changed.

### Persistence

No schema change, no migration. `ContributionRepository` gains (pattern 06: `date` by raw SQL, the
column is cast `::date` / read as text):

- `findById(id, tx): Promise<(StoredContribution & { workspaceId: string }) | null>`. The
  `ownerWorkspaceId` of `assertWorkspaceResource` is `workspaceId`.
- `update(input: { id; workspaceId; version; expectedDate; date; durationMinutes; note }, tx):
Promise<StoredContribution | null>`: one raw
  `UPDATE app.contributions SET date, duration_minutes, note, updated_at = now(), version = version + 1
WHERE id = $1 AND workspace_id = $2 AND version = $3 AND date = $4::date RETURNING …` (as
  `prisma-goal-repository`); `expectedDate` is the stored date the use case locked; `null` on 0
  rows. `goal_id` and `request_id` are never in `SET`.

`PrismaContributionRepository` implements both; `ContributionsModule` provides `UpdateContribution`
with `[UnitOfWork, CallerWorkspace, ContributionGate, ContributionRepository]`.

### Generated client (pattern 07)

This story runs `pnpm --filter @archipelago/api openapi:generate` and commits
`packages/api-client/openapi.json` and `packages/api-client/src/generated` with
`updateContribution`, as US-04-04/16/05/06-api did; `openapi.e2e-spec.ts` fails on drift.

### Side effects

None: no outbox, no email.

### Shared vectors

No new set. `contributionVectors.durationMinutes` and `.note` (US-04-04-api, D-04-22) already cover
the same rules on Edit; the Edit DTO test (`update-contribution.request.dto.spec.ts`) runs them
through `UpdateContributionRequestDto`. `date` and `version` have no vector set (calendar validity
is the shared `IsCalendarDate`; `version` is an api token).

### Test levels (pattern 03, for the plan)

- Unit: use case order and branches with fakes (load `404`/`403`, gate call arguments
  `weekDates`/`goalState`, 0 rows → `404` vs `stale_write`); request DTO vectors; `toApiError`.
- Integration: `update` conditional write (match, wrong version, wrong workspace, wrong
  `expectedDate`, `updated_at`, `goal_id` untouched); cross-week edit with each of the two weeks
  finalized (seeded `finalized_at`, D-04-10); race with a concurrent finalize (CON-AC-41),
  precedent `create-contribution.race.int-spec.ts`; edit racing a delete; a concurrent edit that
  moves the date to another week between this edit's load and its week locks → `409 stale_write`,
  nothing written by this edit, and the same with this edit's `version` set to the moved row's
  version (the made-up-version case, AC-4, CON-AC-41).
- e2e (`contributions-update.e2e-spec.ts`): every code of Errors, precedence pairs from D-04-30,
  cross-week edit with a finalized source week and with a finalized destination week (`409
week_finalized`, row unchanged, AC-2), the `400` cases of AC-3, Completed Goal `200`,
  pre-creation date `200`, restore of an archived Goal does not unlock a finalized week
  (CON-AC-28), foreign Workspace `403` (ADR-011), `goalId` in body `400`, repeat of an applied
  edit `409 stale_write`; OpenAPI lists `updateContribution` (`openapi.e2e-spec.ts`).

## Open points

- Module map row `contributions` is updated at the story's acceptance (Edit delivered).

## Feedback addressed

| Finding | Change                                                                                                                                                       |
| ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| F1      | New section "Generated client (pattern 07)": this story regenerates and commits `openapi.json` and `src/generated`; the open point is removed.               |
| F2      | The conditional write also matches `date = stored.date` (`expectedDate` in `update`); use-case paragraph corrected.                                          |
| F3      | Integration: concurrent date move between load and locks → `409 stale_write`, plus the made-up-version variant; `update` tested with a wrong `expectedDate`. |
| F4      | e2e lists the cross-week cases with a finalized source week and a finalized destination week.                                                                |
| F5      | AC-3 names the `400 validation_failed` cases for `version`, `date` and `:id`.                                                                                |
| F6      | Out of scope: BR-018 met through `WeekCalendar`; BR-009 and BR-011 covered by AC-4.                                                                          |
