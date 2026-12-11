---
artifact_type: context
story: US-04-08-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-10T19:48:37Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-04/US-04-08-api/story.md, version: 3 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: apps/api/AGENTS.md, commit: 6713c3d23d6b }
  - { path: apps/api/docs/api-patterns.md, commit: 28a663ec822b }
  - { path: apps/api/docs/patterns/01-unit-of-work.md, commit: 0a69a6898118 }
  - { path: apps/api/docs/patterns/03-tests.md, commit: 55684421d422 }
  - { path: apps/api/docs/patterns/07-http-errors.md, commit: 029257e94af5 }
  - { path: apps/api/docs/patterns/08-authentication.md, commit: 1f3f21fa4547 }
  - { path: docs/architecture/module-map.md, commit: a35ed0ab8180 }
---

# US-04-08-api — Context

## Story in one line

A signed-in user hard-deletes one of their Contributions through a new endpoint of the
`contributions` module; the delete runs through the existing `ContributionGate` (the week of the
stored date locked open, the Goal locked as an existing one with no date check) and is refused while
the week is finalized or the Goal or its Project is archived; a Completed Goal does not block it, a
second delete answers `404`, and nothing but the row changes (totals are computed on read).

## Sources

### docs/product/archipelago-business-requirements.md

#### §6 Domain concepts — Contribution

> - **Contribution** — Goal fixed at creation; Date/Duration/Note editable only while week open and Goal/Project not archived; hard-deleted with confirmation; never touches Progress. Source S4.

#### BR-009

> - **Rule:** Active ⇄ Archived; no Delete. Archived Project is read-only; blocks new Goals, new/edited/deleted Contributions and Progress updates for its Goals; does not change Goal status/flags or Weekly Focus; restore is immediate and does not restore archived Goals.

#### BR-011

> - **Rule:** A Goal under an archived Project cannot be edited, completed, reopened, restored, progressed or receive Contributions. If both are archived: Restore Project, then Restore Goal.

#### BR-014 (D24)

> - **Rule (cont., D24):** "Current Goal Active" applies to creating a Contribution. An existing Contribution of a Completed, non-archived Goal in an unfinalized week can still be edited and deleted; an Archived Goal or Project blocks both (BR-011).

#### BR-015

> - **Rule:** No create/edit/delete in a finalized week; cross-week date change requires both weeks unfinalized, else the whole update is rejected atomically. Restoring an entity never unlocks a finalized Contribution.

#### FR-025

> - **Acceptance criteria:** Confirmation states that Progress Events are not affected; blocked in finalized weeks or for archived Goal/Project.

#### NFR-002

> - **Requirement:** Every read and write is authorized server-side against the user's Workspace; guessing IDs grants nothing; UI visibility is not authorization.

#### NFR-003

> - **Requirement:** Name uniqueness, progress updates, plan versions, reflection drafts and finalization are safe under concurrent requests; stale writes are rejected, never silently overwritten; finalized history cannot be modified by a race.

#### NFR-003 (D30)

> - **Requirement (cont., D30):** Repeating an action after an unclear failure never applies it twice: a repeated save creates no duplicate Contribution, and repeating Archive, Restore, Complete, Reopen or Finalize on an item already in that state succeeds without any further effect. The application never repeats a change on its own; the user sees the current state and decides.

#### NFR-004

> - **Requirement:** Passwords, tokens (including Google codes and ID tokens), session IDs and reflection text never appear in logs or analytics.

### docs/epics/EPIC-04_Contributions_Management.md

#### §1 Out of scope — Progress Events

> - Deleting or modifying Progress Events as a side effect of Contribution operations.

#### §3 Eligibility — Delete

> - Block if the Contribution week is finalized.
> - Block if its current Goal or Project is Archived; Restore first.
> - On success, remove the Contribution and recalculate affected duration aggregates; **Progress Events remain unchanged**.

#### §3 Restoring archived entities

> - Restoration never makes a finalized Contribution mutable.

#### §4 item 5

> 5. Once a week is finalized, all its Contributions are read-only: no Edit or Delete.

#### §4 item 9

> 9. The backend must handle concurrent finalization and mutations atomically so a finalized week cannot be modified by a race condition.

#### §10 EPIC-02 integration

> - Project archive blocks Contribution creation, editing, and deletion through its Goals.

#### §11 Version

> - A Contribution has a `version` (ADR-012, amended 2026-12-07): Edit sends the version it read and a stale edit is refused with `409 stale_write`; the dialog reloads the saved values and shows the conflict. Delete sends no version.

#### §11 Aggregates

> - Perform mutations and affected aggregate updates consistently; choose transaction/recalculation strategy during implementation.

#### §11 Races

> - Ensure finalization checks and mutations are serialized or otherwise protected from races.

#### §11 Repeated save

> - **Repeated save.** Create Contribution carries a client-generated `requestId`; a repeat after an unclear failure returns the Contribution already created and never adds a second one (BRD NFR-003, D30; ADR-016 §3). Two deliberate identical entries stay possible: each opened dialog has its own `requestId`. A repeated delete of an entry that is already gone is shown as done.

#### CON-AC-18

> - **CON-AC-18:** Finalized Contributions are read-only and cannot be edited or deleted.

#### CON-AC-26

> - **CON-AC-26:** Current Archived Goal or Project blocks Edit and Delete until restored.

#### CON-AC-28

> - **CON-AC-28:** Restoring an entity never unlocks a finalized Contribution.

#### CON-AC-30

> - **CON-AC-30:** Successful Delete updates affected time aggregates.

#### CON-AC-31

> - **CON-AC-31:** Delete does not delete or modify manual Progress Events.

#### CON-AC-40

> - **CON-AC-40:** Backend validates Workspace access, lifecycle restrictions, dates, duration, and week finalization independently of UI.

#### CON-AC-41

> - **CON-AC-41:** Concurrent finalization and Contribution mutations cannot alter finalized history.

### docs/adr/ADR-005-id-strategy.md

#### Consequences — UUID validation

> - Request DTOs that take an ID validate it as a UUID (`class-validator` `IsUUID`).

### docs/adr/ADR-008-api-error-format.md

#### Decision — status → code

> - **Status → typical code:** `400 validation_failed` (with `fieldErrors`), `401` for
>   authentication failures (`invalid_credentials`, `session_invalid`), `403 forbidden`,
>   `404 <resource>_not_found`, `409` for conflicts (`email_already_registered`), `422` for a
>   business rule refusing a valid request, `429 rate_limited`, `500 internal_error`.

#### Decision — OpenAPI

> - **OpenAPI:** one `ApiError` schema, referenced by every endpoint's error responses with the
>   codes it can return.

#### Consequences — e2e

> - e2e tests assert status and `code` (and `fieldErrors` keys), never message text.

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

#### Decision — column

> - **Column.** A resource the user edits and that an epic protects against stale writes has
>   `version integer NOT NULL DEFAULT 1`. In MVP: Project, Goal, Contribution (added by the owner
>   on 2026-12-07: Edit Contribution carries `version`; Delete does not), the Weekly Plan of a
>   week, the Reflection draft of a week.

#### Decision — refusal

> - **Refusal.** A stale write is `409 stale_write` in the ADR-008 format, with no `fieldErrors`
>   and no copy of the current state. The client reads the resource again and shows the conflict.

### docs/adr/ADR-014-weeks-module.md

#### Finalized state and the lock

> - A mutation of week-owned data calls "assert open" for every week it touches (both weeks of a
>   cross-week Contribution edit) before changing anything. The call ensures the row exists and
>   takes a shared row lock on it; a finalized week raises the module's error, which the caller
>   maps to its own `409` code (EPIC-04 "Week finalized").
> - Finalization takes an exclusive lock on the same row, so it waits for running mutations and
>   later mutations see the finalized state. Neither side can slip between check and write.
> - Lock order, to avoid deadlocks: week rows first, in ascending `week_start`, then the module's
>   own rows. This extends api-patterns §1.

### docs/adr/ADR-016-idempotent-mutations.md

#### §5 Deletes

> A repeated delete finds nothing and answers `404 <resource>_not_found`. The web treats a `404`
> on a delete as "already deleted": it closes the dialog and refreshes the list. _(detail)_

#### §6 No automatic retry

> - Neither the BFF nor a mutation hook repeats a mutation on its own. Queries (`GET`) are not
>   affected.

### docs/stories/epic-04/decisions.md

#### D-04-03

> - **Decision:** Every Contribution response carries `version`. Edit sends the version it read; a
>   stale edit is `409 stale_write`, after which the dialog stays open, reloads the saved values and
>   shows the "changed somewhere else" banner of Edit Goal; nothing is retried. Delete sends no
>   version.

#### D-04-08 (eligibility contract)

> The `goals` contract method that answers "can this Goal take a Contribution on this date" (current state, Project Active, Active and not archived during part of the date, the pre-creation exception) is its own story (US-04-03-api, D-03-05), so Create stays one module plus contract calls.

#### D-04-10

> - **Decision:** Nothing can finalize a week before EPIC-08 (ADR-014). The finalized-week rules
>   (CON-AC-12, 17–20, 28, 41) are proven with a week whose `finalized_at` is set by the test or a
>   seed, and the race with a running mutation with a concurrent lock in an integration test.
>   EPIC-08 proves the same with its Finalize action and its workflow. Likewise no Progress Event
>   exists before EPIC-05: US-04-17-api proves that Create, Edit and Delete leave the Goal's
>   progress and `version` untouched; EPIC-05 proves that Progress Events are untouched
>   (CON-AC-31).

#### D-04-12 items 3–5

> 3. **One internal function** of `contributions`, added by Create: lock the weeks (one or more,
>    ascending, ADR-014), check the Goal through the eligibility contract (US-04-03-api), run the
>    caller's write, in one transaction. Edit and Delete reuse it.
> 4. **Edit** (US-04-07-api) and **Delete** (US-04-08-api) are `risk: normal`: the cross-module
>    transaction is built and reviewed once, in Create. This is the owner's reading of
>    `story_rules.risk` for these stories; SPECIFICATION may still raise a risk.
> 5. **Goal/Project lifecycle and Contributions leave each other unchanged** (the old AC-4 of
>    Delete) is its own api story, US-04-17-api, `risk: normal`, after Delete.

#### D-04-20

> - **Decision:** The `goals` eligibility contract (US-04-03-api) checks, in order: Project archived
>   → Goal archived → Goal Completed (creating only, BR-014 D24) → Goal not active on the date
>   (historical, on/after creation). It throws domain errors with codes that every caller (Create,
>   Edit, Delete) maps the same way: `409 project_archived`, `409 goal_archived`,
>   `409 goal_completed`, `422 goal_not_active_on_date`. Web stories show the matching messages.

#### D-04-30 (Edit precedent)

> - **Decision:** Edit Contribution answers its refusals in this order: `400 validation_failed` →
>   `404 contribution_not_found` / `403 forbidden` (the Contribution is loaded by ID and checked
>   first, ADR-011; nothing is locked yet, so a foreign Contribution's week is never revealed) →
>   `422 date_in_future` (the new date, before any week lock, D-04-23) → `409 week_finalized`
>   (source or destination week) → the D-04-20 order (`409 project_archived` → `409 goal_archived`
>   → `422 goal_not_active_on_date`) → `409 stale_write` last, from the conditional write (a
>   blocking state wins over a stale version, as Update Goal). When the conditional write matches no
>   row and the re-read in the same transaction finds the Contribution gone (a concurrent delete),
>   the answer is `404 contribution_not_found`, as for a deleted ID and a repeated delete
>   (ADR-016 §5); a row still present means `409 stale_write`. Web stories map both codes.

## Existing code

`depends_on` is null; everything the story consumes is delivered on this branch.

| What                                                                                                                                                                                                                                                      | Where                                                                                                                                 | Use                                                         |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| `ContributionGate.run` with `date: null`, `goalState: 'existing'`: weeks locked, then `lockForExisting` (no Completed or date check)                                                                                                                      | `contributions/application/contribution-gate.ts`, `goals/application/goal-references.ts`                                              | reuse (D-04-12 item 3)                                      |
| `UpdateContribution` — load by ID → `assertWorkspaceResource({ resourceType: 'contribution', … })` → gate → conditional write → re-read: gone → `WorkspaceResourceNotFoundError('contribution')`, present → `StaleContributionWriteError`                 | `contributions/application/update-contribution.ts`                                                                                    | the shape Delete mirrors                                    |
| `ContributionRepository` (`findById` unlocked, any Workspace; `update` conditional on `version` + `expectedDate`); no delete method yet                                                                                                                   | `contributions/application/contribution-repository.ts`, `infrastructure/prisma-contribution-repository.ts` (raw SQL, `to_char` dates) | add a delete method                                         |
| `ContributionIdParamDto` (UUID `id` param)                                                                                                                                                                                                                | `contributions/presentation/contribution-id.param.dto.ts`                                                                             | reuse for `:id`                                             |
| `toApiError` — one mapping for every Contribution endpoint: `week_finalized`, `contribution_not_found` / `goal_not_found`, `stale_write`, `forbidden`, `project_archived`, `goal_archived`, `goal_completed`, `goal_not_active_on_date`, `date_in_future` | `contributions/presentation/contributions.controller.ts`                                                                              | reuse; no new code needed for D-04-20 codes                 |
| `provide(...)` wiring of use cases                                                                                                                                                                                                                        | `contributions/contributions.module.ts`                                                                                               | add the delete use case                                     |
| `@HttpCode(204)` routes (no body)                                                                                                                                                                                                                         | `identity/presentation/auth.controller.ts`, `account.controller.ts`                                                                   | precedent for a bodiless success (Q2)                       |
| Test support: `compileContributionsTestModule`, `insertContribution`, `contributionRowsOf`, goal fixtures and `waitsForLock`                                                                                                                              | `apps/api/test/support/contributions-test-module.ts`, `contribution-fixtures.ts`, `goal-fixtures.ts`, `goal-status-race.ts`           | int, race and e2e tests                                     |
| Precedent tests: `update-contribution.race.int-spec.ts` (finalization waits for an edit; an edit racing a delete), `contributions-update.e2e-spec.ts`, `openapi.e2e-spec.ts` (one `describes … updateContribution …` case per endpoint)                   | `apps/api/src/modules/contributions/application/`, `apps/api/test/`                                                                   | add the Delete counterparts                                 |
| Generated client                                                                                                                                                                                                                                          | `packages/api-client` (`openapi.json`, `generate` = `openapi-ts`)                                                                     | regenerate after the endpoint is added (root AGENTS §5, §6) |

## Answered by the repository

| #   | Question                                                 | Answer                                                                                                                                                              | Source                                    |
| --- | -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------- |
| R1  | Does a Completed Goal block Delete?                      | No. `lockForExisting` has no Completed check; only Project archived / Goal archived refuse.                                                                         | BR-014 D24, D-04-20, `goal-references.ts` |
| R2  | Is a request body or `version` taken?                    | No body, no `version`.                                                                                                                                              | D-04-03, ADR-012 Column, epic §11         |
| R3  | Order of refusals                                        | `400` → `404`/`403` (before any lock) → `409 week_finalized` → `project_archived` → `goal_archived`; no `422`, no `goal_completed` (D-04-30 minus date and version) | ADR-011, D-04-20, D-04-30                 |
| R4  | Which week is locked?                                    | The week of the stored date only (one week).                                                                                                                        | ADR-014, BR-015                           |
| R5  | A delete repeated after success                          | `404 contribution_not_found`, nothing else changes.                                                                                                                 | ADR-016 §5, AC-3                          |
| R6  | "Totals no longer include it" — anything to recalculate? | No stored aggregate: the List and `GET /contributions/total` compute on read, so removing the row is enough.                                                        | module map `contributions`, CON-AC-30     |
| R7  | Hard or soft delete?                                     | Hard delete of the row; no tombstone. A late Create repeat with the same `requestId` then creates a new row (accepted by ADR-016 §3).                               | BRD §6 Contribution, ADR-016 §3           |
| R8  | Logging                                                  | No new log line; the `403` warn comes from `assertWorkspaceResource`.                                                                                               | ADR-011 Logging, NFR-004                  |
| R9  | Progress, Goal `version`, Progress Events                | Out of scope here: US-04-17-api proves Delete leaves the Goal untouched; EPIC-05 proves Progress Events untouched.                                                  | D-04-10, D-04-12 item 5                   |
| R10 | How is a finalized week tested before EPIC-08?           | Seed `finalized_at` on the week row in the test; the race with a concurrent lock in an int test.                                                                    | D-04-10                                   |
| R11 | `401` without a valid session                            | `SessionGuard` on the route, `session_invalid` / `session_expired`.                                                                                                 | pattern 08, `contributions.controller.ts` |

## Questions for the human

### Q1 [concurrency] — blocking

- **Question:** The stored row is read without a lock, then the gate locks the week of its stored
  date. An Edit can commit between the two and move the Contribution to another week, which this
  Delete has not locked (and which could be finalized meanwhile). What does Delete do then?
- **Why it matters:** an unconditional `DELETE … WHERE id` would remove a row in a week it never
  locked open — the CON-AC-41 / NFR-003 hazard. Decides the repository method, the codes in
  OpenAPI and the race tests; US-04-08-web must map the result.
- **Options:** (A) `DELETE … WHERE id AND workspace_id AND date = <stored date>` (the conditional
  write of pattern 01, like Edit's `expectedDate`, but no `version`); zero rows → re-read in the
  same transaction: gone → `404 contribution_not_found` (concurrent delete), still present (date
  moved) → `409 stale_write`. (B) Same, but on a moved row re-run the gate for the new week —
  an automatic retry, which pattern 01 forbids. (C) Unconditional delete — unsafe.
- **Recommended:** A. An Edit that changes only duration or note in the same week does not block
  the Delete (no `version`, D-04-03). The web reloads the list on `stale_write`, as Edit does.

### Q2 [response] — non-blocking (confirm the recommendation)

- **Question:** Route, operation and success answer.
- **Why it matters:** no `DELETE` route exists yet in `apps/api`; the spec, OpenAPI test and the
  generated client name it, and US-04-08-web calls it.
- **Recommended:** `DELETE /api/v1/contributions/:id`, `operationId: 'deleteContribution'`,
  `@HttpCode(204)` with no body; errors `400`, `401`, `403 forbidden`, `404 contribution_not_found`,
  `409 week_finalized | project_archived | goal_archived` (+ `stale_write` if Q1 = A). Reason: a
  hard delete has nothing to return, and `204` already marks bodiless successes in `identity`.

## Needs an ADR

None. ADR-011, ADR-012, ADR-014 and ADR-016 §5 cover scoping, versioning, the week lock and the
repeat.

## Drift

- `story.md` `epic_refs` names `D-03-05` (EPIC-03 decisions, not an input of this stage); its
  content reaches this story through D-04-08 and the delivered `GoalReferences` contract, quoted
  and listed above.
- PRD CT-02 says "today … in the profile timezone"; BR-013 (higher) uses the timezone of the
  current week. Not relevant to Delete (no date is checked).
