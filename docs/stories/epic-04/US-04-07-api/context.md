---
artifact_type: context
story: US-04-07-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-10T16:46:48Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-04/US-04-07-api/story.md, version: 3 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: apps/api/AGENTS.md, commit: 6713c3d23d6b }
  - { path: apps/api/docs/api-patterns.md, commit: 28a663ec822b }
  - { path: apps/api/docs/patterns/01-unit-of-work.md, commit: 0a69a6898118 }
  - { path: apps/api/docs/patterns/03-tests.md, commit: 55684421d422 }
  - { path: apps/api/docs/patterns/07-http-errors.md, commit: 029257e94af5 }
  - { path: apps/api/docs/patterns/08-authentication.md, commit: 1f3f21fa4547 }
  - { path: docs/architecture/module-map.md, commit: ce369fa0987e }
---

# US-04-07-api — Context

## Story in one line

An endpoint of `contributions` that changes the date, duration or note of an existing
Contribution of the caller's Workspace, conditional on the `version` read (ADR-012), locking the
source and destination weeks in ascending order and re-checking the Goal through the
`ContributionGate` that Create built (D-04-12), so a finalized week, an archived Goal or Project,
a future date or a date the Goal was not active on refuses the whole edit and nothing changes.

## Sources

### docs/product/archipelago-business-requirements.md

#### BR-009

> - **Rule:** Active ⇄ Archived; no Delete. Archived Project is read-only; blocks new Goals, new/edited/deleted Contributions and Progress updates for its Goals; does not change Goal status/flags or Weekly Focus; restore is immediate and does not restore archived Goals.

#### BR-011

> - **Rule:** A Goal under an archived Project cannot be edited, completed, reopened, restored, progressed or receive Contributions. If both are archived: Restore Project, then Restore Goal.

#### BR-012

> - **Rule:** Integer minutes 1–1440 per entry (UI: Hours 0–24 + Minutes 0–59); Note optional ≤500; multiple entries per Goal per day allowed; daily total >24 h shows a non-blocking warning.

#### BR-013

> - **Rule:** Not in the future; defaults to Today in the timezone of the current week (the profile timezone, except after a timezone change, which applies from the next week — BR-018); "not in the future" is judged by the same Today; week membership uses that week's fixed timezone.

#### BR-014

> - **Rule:** Current Goal Active (not Completed, not Archived) and current Project Active; target week unfinalized; for dates on/after Goal creation the Goal must have been Active and not archived during part of that date; for dates before Goal creation the historical check is waived (approved exception).

#### BR-014 — D23

> - **Rule (cont., D23):** The historical check reads only the Goal's own state. The Project must be Active now; periods in which the Project was archived in the past are not checked and no Project archive history is kept for this rule.

#### BR-014 — D24

> - **Rule (cont., D24):** "Current Goal Active" applies to creating a Contribution. An existing Contribution of a Completed, non-archived Goal in an unfinalized week can still be edited and deleted; an Archived Goal or Project blocks both (BR-011).

#### BR-015

> - **Rule:** No create/edit/delete in a finalized week; cross-week date change requires both weeks unfinalized, else the whole update is rejected atomically. Restoring an entity never unlocks a finalized Contribution.

#### BR-018

> - **Rule:** Week = [Monday 00:00, next Monday 00:00) in the week's snapshotted IANA timezone; profile timezone change applies from the next calendar week and never re-buckets history. Week ID = local Monday date.

#### FR-024

> - **Acceptance criteria:** Goal locked; Date/Duration/Note editable; cross-week move only if both weeks open, else whole update rejected.

#### NFR-002

> - **Requirement:** Every read and write is authorized server-side against the user's Workspace; guessing IDs grants nothing; UI visibility is not authorization.

#### NFR-003

> - **Requirement:** Name uniqueness, progress updates, plan versions, reflection drafts and finalization are safe under concurrent requests; stale writes are rejected, never silently overwritten; finalized history cannot be modified by a race.

#### NFR-003 — D30

> - **Requirement (cont., D30):** Repeating an action after an unclear failure never applies it twice: a repeated save creates no duplicate Contribution, and repeating Archive, Restore, Complete, Reopen or Finalize on an item already in that state succeeds without any further effect. The application never repeats a change on its own; the user sees the current state and decides.

### docs/epics/EPIC-04_Contributions_Management.md

#### §1 Out of scope

> - Moving an existing Contribution to a different Goal.

#### §2 Model — fields

> | `goalId` | Required Goal reference; immutable after creation. |
> | `date` | Required calendar date, interpreted under the relevant weekly timezone rules; cannot be in the future. |
> | `durationMinutes` | Required integer, 1–1440 inclusive. |
> | `note` | Optional, maximum 500 characters. |

#### §2 Daily total

> The total across Contributions on one calendar day may exceed 24 hours; display a warning, **do not block saving**.

#### §3 Server-side enforcement

> All mutations are authorized and validated server-side; disabled UI actions are not sufficient enforcement.

#### §3 Create — historical date and pre-creation exception (referenced by Edit)

> - For a Contribution date **on or after Goal creation**, the Goal must have been **Active and not Archived** during at least part of the selected date.
> - **Approved pre-creation backfill exception:** A Contribution date **before Goal creation** is permitted without requiring the Goal to have existed or been Active on that historical date. The current Goal and Project must both be Active, the target week must be unfinalized, the date must not be in the future, and all normal field/duration validation applies. Never reject solely because `date < goal.createdAt`.

#### §3 Edit

> - Goal ID is immutable; only Date, Duration, and Note may change.
> - Current Archived Goal or Archived Project blocks editing until the appropriate Restore action.
> - Both the source week and destination week must be unfinalized (including when the edit crosses weeks).
> - Date eligibility must be revalidated on Save using the same pre-creation exception and post-creation historical rules as Create, alongside current Goal/Project status.
> - If a target week is finalized, reject the entire update; the original record stays unchanged.

#### §3 Restoring archived entities

> - Restoration never makes a finalized Contribution mutable.

#### §4 items 5, 6, 8, 9

> 5. Once a week is finalized, all its Contributions are read-only: no Edit or Delete.
> 6. Cross-week Date changes require **both** source and destination weeks to be open.

> 8. For dates on/after Goal creation, historical Goal lifecycle eligibility applies alongside current-state restrictions. For dates before Goal creation, waive only the historical Active-on-date requirement; current Goal/Project Active status and all other checks remain mandatory.
> 9. The backend must handle concurrent finalization and mutations atomically so a finalized week cannot be modified by a race condition.

#### §4 Approved messages

> - `Week finalized`
> - `Goal was not active on this date`
> - `Future dates are not allowed`

#### CF-04

> 3. Change Date, Duration, or Note; Goal remains locked.
> 4. Validate both weeks, historical date, and entity restrictions.
> 5. Save atomically and update aggregates; otherwise retain data and show error.

#### CF-07

> 2. Verify source and destination weeks are both unfinalized.
> 3. If eligible, save and refresh both weeks' aggregates.
> 4. If not, reject the update and preserve the original Contribution.

#### CON-AC-04, 05, 07

> - **CON-AC-04:** Total Duration must be 1–1440 minutes; `24h 00m` valid, `24h 01m` and `0h 00m` invalid.
> - **CON-AC-05:** Note is optional, maximum 500 characters.

> - **CON-AC-07:** Future dates are rejected with inline validation.

#### CON-AC-13, 14

> - **CON-AC-13:** A Contribution dated before Goal creation is allowed when the current Goal and Project are Active, the target week is unfinalized, the date is not future, and normal validation passes; historical Active-on-date is explicitly waived for this case.
> - **CON-AC-14:** For dates on/after Goal creation, Goal must have been Active and not Archived during some part of the selected date; for pre-creation dates, CON-AC-13 takes precedence.

#### CON-AC-18, 19, 20

> - **CON-AC-18:** Finalized Contributions are read-only and cannot be edited or deleted.
> - **CON-AC-19:** Cross-week Date changes require both weeks to be unfinalized.
> - **CON-AC-20:** A finalized destination week causes an atomic rejection; original record is unchanged.

#### CON-AC-24, 25, 26

> - **CON-AC-24:** Goal is immutable after Contribution creation.
> - **CON-AC-25:** Eligible edits can modify Date, Duration, and Note.
> - **CON-AC-26:** Current Archived Goal or Project blocks Edit and Delete until restored.

#### CON-AC-28

> - **CON-AC-28:** Restoring an entity never unlocks a finalized Contribution.

#### CON-AC-40, 41

> - **CON-AC-40:** Backend validates Workspace access, lifecycle restrictions, dates, duration, and week finalization independently of UI.
> - **CON-AC-41:** Concurrent finalization and Contribution mutations cannot alter finalized history.

#### §10 Cross-epic

> - Project archive blocks Contribution creation, editing, and deletion through its Goals.

> - Contribution deletion or duration changes never automatically modify Progress Events.

#### §11 version

> - A Contribution has a `version` (ADR-012, amended 2026-12-07): Edit sends the version it read and a stale edit is refused with `409 stale_write`; the dialog reloads the saved values and shows the conflict. Delete sends no version.

#### §11 Goal lifecycle history

> - **Goal lifecycle history** comes from the Goals module contract (EPIC-03 §7); this module does not read Goal tables. Only the Goal's own state is checked historically; the Project must be Active now and no Project archive history is needed (BR-014, D23).

### docs/stories/epic-04/decisions.md

#### D-04-03

> - **Decision:** Every Contribution response carries `version`. Edit sends the version it read; a stale edit is `409 stale_write`, after which the dialog stays open, reloads the saved values and shows the "changed somewhere else" banner of Edit Goal; nothing is retried. Delete sends no version.

#### D-04-10

> Nothing can finalize a week before EPIC-08 (ADR-014). The finalized-week rules (CON-AC-12, 17–20, 28, 41) are proven with a week whose `finalized_at` is set by the test or a seed, and the race with a running mutation with a concurrent lock in an integration test.

> Likewise no Progress Event exists before EPIC-05: US-04-17-api proves that Create, Edit and Delete leave the Goal's progress and `version` untouched; EPIC-05 proves that Progress Events are untouched (CON-AC-31).

#### D-04-12 — items 3, 4

> 3. **One internal function** of `contributions`, added by Create: lock the weeks (one or more, ascending, ADR-014), check the Goal through the eligibility contract (US-04-03-api), run the caller's write, in one transaction. Edit and Delete reuse it.
> 4. **Edit** (US-04-07-api) and **Delete** (US-04-08-api) are `risk: normal`: the cross-module transaction is built and reviewed once, in Create. This is the owner's reading of `story_rules.risk` for these stories; SPECIFICATION may still raise a risk.

#### D-04-14

> - **Decision:** BR-013 vs ADR-014 is settled by wording only: "Today" (the default Create date and the limit of "not in the future") and the current week are the date and the week in the timezone of the current week, as ADR-014 and the delivered US-03-11-api already do.

#### D-04-20

> - **Decision:** The `goals` eligibility contract (US-04-03-api) checks, in order: Project archived → Goal archived → Goal Completed (creating only, BR-014 D24) → Goal not active on the date (historical, on/after creation). It throws domain errors with codes that every caller (Create, Edit, Delete) maps the same way: `409 project_archived`, `409 goal_archived`, `409 goal_completed`, `422 goal_not_active_on_date`. Web stories show the matching messages.

#### D-04-21

> - **Decision:** A Contribution's date (Create, and the new date of Edit) is any valid calendar date not after today; there is no lower bound, also before the Workspace's registration or first timezone entry (such a week takes the earliest entry's timezone, D-04-17). No extra refusal, code or vector.

#### D-04-22

> - **Decision:** The Note (Create and Edit) follows the Description rules (PRJ-BR-010, D-02-07, D-02-12) with the bound 500: both ends trimmed, empty or blank after trim stored as `null`, `\p{Cc}` other than tab/LF/CR refused (`control_characters`), length in UTF-16 units counted after trim, no NFC; `null` or absent = no note. `contributionVectors.note` is a `NormalizedVectorSet` with `stored` entries (ADR-004), written by US-04-04-api.

#### D-04-23

> - **Decision:** A Contribution date after today (today in the timezone of the current week, D-04-14) is refused by the use case with `422 date_in_future` (no `fieldErrors`; "today" is per Workspace, so it is not a DTO bound). Refusals apply in this order: `400 validation_failed` → `422 date_in_future` (before any week lock, so no row is created for a future week) → `409 week_finalized` → `404 goal_not_found` / `403 forbidden` → the D-04-20 order. The week is the caller's own, so `409` before `403` reveals nothing about another Workspace. Web stories show "Future dates are not allowed" for `date_in_future`.

### docs/adr/ADR-012-optimistic-concurrency.md

#### Decision — Column, Read, Write, Refusal

> - **Column.** A resource the user edits and that an epic protects against stale writes has `version integer NOT NULL DEFAULT 1`. In MVP: Project, Goal, Contribution (added by the owner on 2026-12-07: Edit Contribution carries `version`; Delete does not), the Weekly Plan of a week, the Reflection draft of a week. A Goal has one `version` for its metadata, status, archive flag and progress.
> - **Read.** Every response DTO of such a resource includes `version`.
> - **Write.** A request that changes field values (edit a Project or Goal, update progress, save a plan, autosave a draft) carries the `version` the client read (required integer ≥ 1). The adapter writes with a conditional statement in the use case's transaction — `UPDATE … SET …, version = version + 1 WHERE id = $1 AND version = $2` — and zero rows means the write is stale (api-patterns §1, conditional write).
> - **Refusal.** A stale write is `409 stale_write` in the ADR-008 format, with no `fieldErrors` and no copy of the current state. The client reads the resource again and shows the conflict.

### docs/adr/ADR-014-weeks-module.md

#### Finalized state and the lock

> - A mutation of week-owned data calls "assert open" for every week it touches (both weeks of a cross-week Contribution edit) before changing anything. The call ensures the row exists and takes a shared row lock on it; a finalized week raises the module's error, which the caller maps to its own `409` code (EPIC-04 "Week finalized").
> - Finalization takes an exclusive lock on the same row, so it waits for running mutations and later mutations see the finalized state. Neither side can slip between check and write.
> - Lock order, to avoid deadlocks: week rows first, in ascending `week_start`, then the module's own rows. This extends api-patterns §1.

### docs/adr/ADR-011-workspace-scoping.md

#### Decision — resolution, resource by ID, logging, tests

> - **Resolution.** The `workspaces` module publishes one application contract that returns the caller's Workspace for a `userId` inside the caller's transaction. A use case takes `principal.userId` (`@CurrentPrincipal()`, api-patterns §8), resolves the Workspace through that contract, and passes `workspaceId` on. No endpoint accepts a Workspace ID from the URL, query or body.

> - **A single resource by ID** is loaded by ID, then checked:
>   1. no row → `404 <resource>_not_found`;
>   2. a row of another Workspace → `403 forbidden`, with no detail about the resource;
>   3. otherwise the use case continues.
>      The check is one shared application helper used by every module's use cases, so the order and the codes cannot differ between modules. A write uses the same load-then-check inside its transaction before it changes anything.

> - **Logging.** A `403` from this rule is logged once at `warn` with `userId` and the resource type and ID (ADR-007); it is a signal of a bug or of probing.
> - **Tests.** Every module has an integration or e2e test that reads and mutates each of its resources as a user of another Workspace and expects `403`, and lists them and expects an empty result.

### docs/adr/ADR-016-idempotent-mutations.md

#### §1 Edits — `version`

> A repeated edit is handled by ADR-012. If the first attempt was applied, the repeat is `409 stale_write`; the client re-reads the resource and sees the change. Nothing is applied twice.

#### §5 Deletes

> A repeated delete finds nothing and answers `404 <resource>_not_found`.

### docs/adr/ADR-008-api-error-format.md

#### Decision — status → code, validation

> - **Status → typical code:** `400 validation_failed` (with `fieldErrors`), `401` for authentication failures (`invalid_credentials`, `session_invalid`), `403 forbidden`, `404 <resource>_not_found`, `409` for conflicts (`email_already_registered`), `422` for a business rule refusing a valid request, `429 rate_limited`, `500 internal_error`.
> - **Validation:** one global `ValidationPipe` with explicitly configured options (`whitelist`, `forbidNonWhitelisted`, `transform`) and an `exceptionFactory` that turns `class-validator` results into `400 validation_failed` with `fieldErrors` = property → constraint codes in snake_case (`is_email`, `max_length`); nested properties use dot paths.

### docs/adr/ADR-006-date-time-handling.md

#### Decision — calendar dates, now

> - **Calendar dates** (a day, e.g. a week's local Monday): PostgreSQL `date`, a `YYYY-MM-DD` string in code and on the wire, never a `Date`.

> - **"Now"** comes from an injectable `Clock` port (`now(): Date`) in `src/common/`; domain and application code never call `new Date()` / `Date.now()` directly, so tests control time. The first story that needs it adds it.

### docs/adr/ADR-017-date-library.md

#### Decision — other modules

> - **Other modules** do no timezone arithmetic. They ask the `weeks` contract (ADR-014).

### docs/adr/ADR-005-id-strategy.md

#### Consequences — UUID in requests

> - Request DTOs that take an ID validate it as a UUID (`class-validator` `IsUUID`).

### docs/adr/ADR-004-shared-validation-vectors.md

#### Decision — ownership

> - Ownership: the **api** story that owns the rule writes the set (at `TEST_FIRST`, as a test fixture with its hash in `tests.md`); the **web** story only imports it. A missing set is an api contract gap (`stage-map.yaml` → `web_depends_on_api`).

## Existing code

Delivered by US-04-01/03/04/05/06/16-api (module map → `contributions`, `goals`, `weeks`).

| What                                                                                                                                                                                                                                               | Where                                                                                                      | Use                                                                                                                                                                      |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `ContributionGate.run({ caller, goalId, date, weekDates, goalState }, write, tx)` — future date (`ContributionDateInFutureError`) → `WeekLock.assertOpen` over `weekOf` of each date → `lockForNew` / `lockForExisting` → `write(goal)`            | `contributions/application/contribution-gate.ts`                                                           | reuse with `goalState: 'existing'`, `date` = new date, `weekDates` = [stored date, new date]; do not duplicate the lock order                                            |
| `WeekLock.assertOpen` — dedups, sorts ascending, creates and locks rows `FOR SHARE`, throws `WeekFinalizedError` for the lowest finalized week                                                                                                     | `weeks/application/week-lock.ts` (contract)                                                                | reached through the gate                                                                                                                                                 |
| `GoalReferences.lockForExisting` — Goal 404/403, Project `lockOfChild`, Goal `FOR SHARE`; Project archived → Goal archived → (no Completed check) → not active on `date` with the pre-creation waiver                                              | `goals/application/goal-references.ts` (contract)                                                          | reached through the gate; returns `{ goalId, projectId }`                                                                                                                |
| `ContributionRepository` — `findByRequestId`, `list`, `total`, `create`; **no** `findById` and **no** conditional `update`                                                                                                                         | `contributions/application/contribution-repository.ts`, `infrastructure/prisma-contribution-repository.ts` | add a load by ID (with `workspaceId` for the check) and the conditional write of pattern 01                                                                              |
| `StoredContribution`, `ContributionView`, `ContributionResponseDto.from` (`id, goalId, projectId, date, durationMinutes, note, version`)                                                                                                           | `create-contribution.ts`, `presentation/contribution.response.dto.ts`                                      | reuse for the `200` body                                                                                                                                                 |
| `CreateContributionRequestDto` — `date` `@IsCalendarDate`, `durationMinutes` `@IsInt @Min(1) @Max(1440)`, `note` `trimToNull` + control chars + `MaxUtf16Length(500)`                                                                              | `presentation/create-contribution.request.dto.ts`                                                          | the Edit body picks `date`, `durationMinutes`, `note` (as `UpdateGoalRequestDto` does with `PickType`) and adds `version` `@IsInt @Min(1) @Max(2147483647)` (pattern 01) |
| `GoalIdParamDto` (`@IsUUID() id`)                                                                                                                                                                                                                  | `goals/presentation/goal-id.param.dto.ts`                                                                  | precedent for the `:id` param                                                                                                                                            |
| `toApiError` — one mapping for every Contribution endpoint; maps **every** `WorkspaceResourceNotFoundError` to `goal_not_found`                                                                                                                    | `presentation/contributions.controller.ts`                                                                 | must branch on `resourceType` so the Contribution's own miss is `contribution_not_found`; add `stale_write`                                                              |
| `assertWorkspaceResource`; `WorkspaceResourceType = 'project' \| 'goal'`                                                                                                                                                                           | `workspaces/application/workspace-resource-access.ts` (contract)                                           | add `'contribution'` (pattern 08)                                                                                                                                        |
| `UpdateGoal` + `PATCH /goals/:id` — full field set + `version`; lifecycle refusals before stale; on 0 rows re-read decides                                                                                                                         | `goals/application/update-goal.ts`, `goals/presentation/goals.controller.ts`                               | precedent for route, body and re-read                                                                                                                                    |
| Global `ValidationPipe` with `forbidNonWhitelisted: true`                                                                                                                                                                                          | `src/common/validation-pipe.ts`                                                                            | an unknown body key (`goalId`, `requestId`) is `400 validation_failed`                                                                                                   |
| `contributionVectors = { durationMinutes, note }`                                                                                                                                                                                                  | `packages/shared/src/validation-vectors/contribution.ts`                                                   | the same field rules; no new set                                                                                                                                         |
| Test support: `week-fixtures.ts` (`finalizeWeek`, seeded `finalized_at`), `contribution-fixtures.ts`, `fake-clock.ts`, `week-e2e.ts`; race precedent `create-contribution.race.int-spec.ts`; e2e precedent `test/contributions-create.e2e-spec.ts` | `apps/api/test/support/`, `src/modules/contributions/application/`                                         | reuse for finalized weeks (D-04-10), the CON-AC-41 race and the `403` test (ADR-011)                                                                                     |
| Schema `Contribution` — `version Int @default(1)`, `updatedAt @updatedAt`, composite FK `(goalId, workspaceId)`                                                                                                                                    | `apps/api/prisma/schema.prisma`                                                                            | no migration needed                                                                                                                                                      |

## Answered by the repository

| #   | Question                                                     | Answer                                                                                                                                                                           | Source                                            |
| --- | ------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------- |
| R1  | Route and body shape?                                        | `PATCH /contributions/:id` (`:id` a UUID), body = the full editable state `{ date, durationMinutes, note?, version }`, as `PATCH /goals/:id`; answer `200` with the Contribution | `UpdateGoal` precedent, ADR-012, ADR-005          |
| R2  | How is "Goal cannot be changed" enforced?                    | The body has no `goalId`; a `goalId` (or `requestId`) sent anyway is `400 validation_failed` (`whitelist_validation`)                                                            | AC-1, CON-AC-24, ADR-008, `forbidNonWhitelisted`  |
| R3  | Does an absent `note` clear the stored note?                 | Yes: `null` or absent = no note; blank after trim is stored `null`                                                                                                               | D-04-22                                           |
| R4  | Which weeks are locked?                                      | The week of the stored date and of the new date, once each, ascending, in the edit's transaction; same week → one lock                                                           | ADR-014, pattern 01, `WeekLock.assertOpen`        |
| R5  | Source and destination finalized — one code or two?          | One: `409 week_finalized` for either                                                                                                                                             | ADR-014 "maps to its own `409`", epic §4 messages |
| R6  | Is the date re-checked when it did not change?               | Yes: future date and historical eligibility are re-checked on every save with the date sent                                                                                      | epic §3 Edit, AC-3                                |
| R7  | Completed Goal?                                              | Accepted (`lockForExisting` skips the Completed check)                                                                                                                           | BR-014 D24, D-04-20                               |
| R8  | Lower bound of the new date?                                 | None                                                                                                                                                                             | D-04-21                                           |
| R9  | Can the Goal of a stored Contribution be foreign or missing? | No: composite FK `(goal_id, workspace_id)`; a Goal `404`/`403` from the gate after the Contribution check is unreachable                                                         | schema, ADR-011                                   |
| R10 | Unchanged values?                                            | Still written: `200` with `version` + 1, as Update Goal (no no-op detection)                                                                                                     | `prisma-goal-repository.update`, ADR-012 Write    |
| R11 | Daily total > 24 h?                                          | Never refused by the api; the warning is web (US-04-18-web)                                                                                                                      | epic §2, BR-012, D-04-13                          |
| R12 | Aggregates to update?                                        | None stored: totals are computed on read                                                                                                                                         | module map → `contributions` (Total)              |
| R13 | Repeat after an unclear failure?                             | No `requestId`; a repeat of an applied edit is `409 stale_write`                                                                                                                 | ADR-016 §1, NFR-003 D30                           |
| R14 | Progress and Goal `version` untouched?                       | Yes; proven by US-04-17-api, not here                                                                                                                                            | D-04-10                                           |
| R15 | Story AC-3 "after its creation day"                          | Read as BR-014 "on/after Goal creation": the creation day itself is checked historically (`lockForExisting`: `day.end > createdAt`)                                              | BR-014, CON-AC-14                                 |

## Questions for the human

### Q1 [errors] — blocking

- **Question:** In which order are Edit's refusals answered? D-04-23 fixed Create's order and
  names US-04-07-api, but its reason ("the week is the caller's own, so `409` before `403`
  reveals nothing") does not hold here: Edit's source week comes from the stored row of a
  Contribution that may belong to another Workspace, and Edit adds `404 contribution_not_found`
  and `409 stale_write`, which D-04-23 does not place.
- **Why it matters:** the e2e tests assert one code per case with several refusals true at once;
  the web maps each code to its message; the use case's call order follows it.
- **Recommended:** `400 validation_failed` → `404 contribution_not_found` / `403 forbidden` (the
  Contribution loaded by ID and checked first, ADR-011; nothing locked yet) →
  `422 date_in_future` (new date, before any week lock, D-04-23) → `409 week_finalized` (either
  week) → D-04-20 (`409 project_archived` → `409 goal_archived` →
  `422 goal_not_active_on_date`) → `409 stale_write` last, from the conditional write (a blocking
  state wins over a stale version, pattern 01, `UpdateGoal`): a reload would show the same
  refusal, so reporting stale first only costs the user a round trip.

### Q2 [concurrency] — non-blocking

- **Question:** The conditional write matches no row and the re-read in the same transaction
  finds the Contribution gone (deleted concurrently). `404 contribution_not_found` or
  `409 stale_write`?
- **Why it matters:** the Edit dialog (US-04-13-web) reloads on `stale_write`; a reload of a
  deleted row would fail anyway.
- **Recommended:** `404 contribution_not_found`, the same answer as loading a deleted ID and as a
  repeated delete (ADR-016 §5); otherwise `409 stale_write`.

## Needs an ADR

None.

## Drift

None. PRD v1.2 CT-05 / CT-06 agree with BR-014 / BR-015 (BRD C10 resolved for S4).
