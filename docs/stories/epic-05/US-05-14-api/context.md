---
artifact_type: context
story: US-05-14-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-14T15:50:36Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-05/US-05-14-api/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: apps/api/AGENTS.md, commit: 6713c3d23d6b }
  - { path: apps/api/docs/api-patterns.md, commit: 587742a7567f }
  - { path: apps/api/docs/patterns/01-unit-of-work.md, commit: fac46a91d257 }
  - { path: apps/api/docs/patterns/03-tests.md, commit: 587742a7567f }
  - { path: apps/api/docs/patterns/07-http-errors.md, commit: 029257e94af5 }
  - { path: apps/api/docs/patterns/08-authentication.md, commit: 5cbca0676551 }
  - { path: apps/api/docs/patterns/10-lists.md, commit: 441aca804ab4 }
  - { path: docs/architecture/module-map.md, commit: 587742a7567f }
---

# US-05-14-api — Context

## Story in one line

Flip the one switch in `goals` `GoalReferences.lockForExisting` so that Edit and Delete Contribution
also refuse a Completed Goal (`409 goal_completed`, D-05-16), in the D-04-20 slot of the existing
refusal orders (D-04-30, D-04-31) and under the existing `goals` lock. Add to every Contributions
list row whether its Goal is Completed, so the web can show such rows read-only.

## Sources

### docs/stories/epic-05/decisions.md

#### D-05-16

> - **Decision:** A Contribution whose Goal is Completed can be neither edited nor deleted, on Goal
>   Details and on the Contributions List alike. NestJS enforces it (authoritative); the web shows
>   such rows read-only with a restriction reason, as a finalized week or an archived Goal or
>   Project (EPIC-04 CON-AC-18, CON-AC-26…28). Reopen Goal lifts it; creating a Contribution keeps
>   its own Completed refusal (CON-AC-15). It supersedes BRD BR-014 (cont., D24) "An existing
>   Contribution of a Completed, non-archived Goal in an unfinalized week can still be edited and
>   deleted" and EPIC-04 Q-04-2 "Allowed" and §13 item 6.

#### D-05-16 — ownership of the amendment

> - **Owned by US-05-14-api** (Promote at its HUMAN_ACCEPTANCE, unless the owner makes it first;
>   asked for before `/so:start US-05-14-api`): amend BRD BR-014
>   (cont., D24), FR-024 and FR-025, and EPIC-04 (§3 Edit and Delete, CON-AC-26 or a new AC, Q-04-2,
>   §13 item 6, revision log), where the Contribution edit and delete rules live. No stage may
>   write `docs/product/` or `docs/epics/`; until the edit, a story's CONTEXT finds the BRD in
>   conflict with this decision (BRD precedence, AGENTS.md §5.1).

#### D-05-21 items 2–3

> 2. The Contributions list row does not say whether its Goal is Completed (`ContributionGoalDto`
>    has `id`, `name`, `archived`): the field joins the refusal in US-05-14-api (AC-5), so the
>    web stories have their contract.
> 3. US-05-14-api is proposed `risk: high`: it spans `goals` and `contributions`.

### docs/stories/epic-04/decisions.md

#### D-04-20

> - **Decision:** The `goals` eligibility contract (US-04-03-api) checks, in order: Project archived
>   → Goal archived → Goal Completed (creating only, BR-014 D24) → Goal not active on the date
>   (historical, on/after creation). It throws domain errors with codes that every caller (Create,
>   Edit, Delete) maps the same way: `409 project_archived`, `409 goal_archived`,
>   `409 goal_completed`, `422 goal_not_active_on_date`. Web stories show the matching messages.

#### D-04-23

> - **Decision:** A Contribution date after today (today in the timezone of the current week,
>   D-04-14) is refused by the use case with `422 date_in_future` (no `fieldErrors`; "today" is per
>   Workspace, so it is not a DTO bound). Refusals apply in this order: `400 validation_failed` →
>   `422 date_in_future` (before any week lock, so no row is created for a future week) →
>   `409 week_finalized` → `404 goal_not_found` / `403 forbidden` → the D-04-20 order. The week is
>   the caller's own, so `409` before `403` reveals nothing about another Workspace. Web stories
>   show "Future dates are not allowed" for `date_in_future`.

#### D-04-24

> - **Decision:** A Create Contribution whose `requestId` already created a Contribution in the
>   caller's Workspace answers `200` with that stored Contribution before any of Create's refusals
>   (D-04-23 order, D-04-20 codes): only `400 validation_failed` comes first. A repeat therefore
>   never shows a refusal for an entry that was saved, whatever its own values and whatever changed
>   since (week finalized, Goal archived or completed). The unique-index violation of ADR-016 §3
>   stays as the path for two simultaneous first requests. Web stories treat `200` and `201` alike.

#### D-04-30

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

#### D-04-31

> - **Decision:** Delete Contribution answers its refusals in this order: `400 validation_failed`
>   (non-UUID `id`) → `404 contribution_not_found` / `403 forbidden` (loaded by ID and checked
>   first, ADR-011, before any lock) → `409 week_finalized` (the week of the stored date) →
>   `409 project_archived` → `409 goal_archived` (D-04-20; a Completed Goal does not block,
>   BR-014 D24) → the conditional delete. The delete is conditional on the stored date it read
>   (`id`, Workspace and `date`; no `version`, D-04-03), so it never removes a row from a week it did
>   not lock open. When it matches no row, a re-read in the same transaction decides: gone →
>   `404 contribution_not_found` (a concurrent or repeated delete, ADR-016 §5); still present (an
>   Edit moved its date) → `409 stale_write`. Nothing is retried. The web maps `404` as "already
>   deleted" and `409 stale_write` by reloading the list.

### docs/product/archipelago-business-requirements.md

#### BR-010

> - **Rule:** Status (Active/Completed) and Archived are independent. **Mark as Completed** only for an Active, non-archived Goal at 100% with confirmation; reaching 100% never completes automatically. Completed locks progress and blocks new Contributions until **Reopen**, which keeps progress and creates no Progress Event. Completed Goals may still have metadata edited.

#### BR-011

> - **Rule:** A Goal under an archived Project cannot be edited, completed, reopened, restored, progressed or receive Contributions. If both are archived: Restore Project, then Restore Goal.

#### BR-014 (Rule and D23)

> - **Rule:** Current Goal Active (not Completed, not Archived) and current Project Active; target week unfinalized; for dates on/after Goal creation the Goal must have been Active and not archived during part of that date; for dates before Goal creation the historical check is waived (approved exception).
> - **Rule (cont., D23):** The historical check reads only the Goal's own state. The Project must be Active now; periods in which the Project was archived in the past are not checked and no Project archive history is kept for this rule.

#### BR-015

> - **Rule:** No create/edit/delete in a finalized week; cross-week date change requires both weeks unfinalized, else the whole update is rejected atomically. Restoring an entity never unlocks a finalized Contribution.

#### FR-024

> - **Acceptance criteria:** Goal locked; Date/Duration/Note editable; cross-week move only if both weeks open, else whole update rejected.

#### FR-025

> - **Acceptance criteria:** Confirmation states that Progress Events are not affected; blocked in finalized weeks or for archived Goal/Project.

#### NFR-002

> - **Requirement:** Every read and write is authorized server-side against the user's Workspace; guessing IDs grants nothing; UI visibility is not authorization.

#### NFR-003

> - **Requirement:** Name uniqueness, progress updates, plan versions, reflection drafts and finalization are safe under concurrent requests; stale writes are rejected, never silently overwritten; finalized history cannot be modified by a race.
> - **Requirement (cont., D30):** Repeating an action after an unclear failure never applies it twice: a repeated save creates no duplicate Contribution, and repeating Archive, Restore, Complete, Reopen or Finalize on an item already in that state succeeds without any further effect. The application never repeats a change on its own; the user sees the current state and decides.

### docs/epics/EPIC-04_Contributions_Management.md

#### §3 Edit

> - Goal ID is immutable; only Date, Duration, and Note may change.
> - Current Archived Goal or Archived Project blocks editing until the appropriate Restore action.
> - Both the source week and destination week must be unfinalized (including when the edit crosses weeks).
> - Date eligibility must be revalidated on Save using the same pre-creation exception and post-creation historical rules as Create, alongside current Goal/Project status.
> - If a target week is finalized, reject the entire update; the original record stays unchanged.

#### §3 Delete

> - Requires confirmation.
> - Block if the Contribution week is finalized.
> - Block if its current Goal or Project is Archived; Restore first.
> - On success, remove the Contribution and recalculate affected duration aggregates; **Progress Events remain unchanged**.

#### §6 Contributions List

> Columns: **Date | Goal | Project | Duration | Note | Actions**. Show relevant Edit/Delete actions only when eligible. Provide Empty, Loading, and Server Error states, with retry on load error.

#### CON-AC-15

> - **CON-AC-15:** Currently Completed Goal must be Reopened before new historical or current Contributions.

#### CON-AC-18

> - **CON-AC-18:** Finalized Contributions are read-only and cannot be edited or deleted.

#### CON-AC-26

> - **CON-AC-26:** Current Archived Goal or Project blocks Edit and Delete until restored.

#### CON-AC-27

> - **CON-AC-27:** If both Project and Goal are Archived, Project must be restored first.

#### CON-AC-33

> - **CON-AC-33:** List shows Date, Goal, Project, Duration, Note, Actions.

#### CON-AC-40

> - **CON-AC-40:** Backend validates Workspace access, lifecycle restrictions, dates, duration, and week finalization independently of UI.

#### CON-AC-41

> - **CON-AC-41:** Concurrent finalization and Contribution mutations cannot alter finalized history.

### docs/epics/EPIC-05_Progress_Tracking.md

#### §2.1 rule 9

> 9. Progress is independent of Contributions. Creating, editing, or deleting Contributions never automatically modifies Goal progress or Progress Events.

### docs/adr/ADR-008-api-error-format.md

#### Decision — Status → typical code

> - **Status → typical code:** `400 validation_failed` (with `fieldErrors`), `401` for
>   authentication failures (`invalid_credentials`, `session_invalid`), `403 forbidden`,
>   `404 <resource>_not_found`, `409` for conflicts (`email_already_registered`), `422` for a
>   business rule refusing a valid request, `429 rate_limited`, `500 internal_error`.

### docs/adr/ADR-011-workspace-scoping.md

#### Decision — Resolution

> - **Resolution.** The `workspaces` module publishes one application contract that returns the
>   caller's Workspace for a `userId` inside the caller's transaction. A use case takes
>   `principal.userId` (`@CurrentPrincipal()`, api-patterns §8), resolves the Workspace through that
>   contract, and passes `workspaceId` on. No endpoint accepts a Workspace ID from the URL, query or
>   body.

### docs/adr/ADR-012-optimistic-concurrency.md

#### Decision — Column

> - **Column.** A resource the user edits and that an epic protects against stale writes has
>   `version integer NOT NULL DEFAULT 1`. In MVP: Project, Goal, Contribution (added by the owner
>   on 2026-12-07: Edit Contribution carries `version`; Delete does not), the Weekly Plan of a
>   week, the Reflection draft of a week. A Goal has one `version` for its metadata, status, archive flag and
>   progress.

#### Decision — Refusal

> - **Refusal.** A stale write is `409 stale_write` in the ADR-008 format, with no `fieldErrors`
>   and no copy of the current state. The client reads the resource again and shows the conflict.

### docs/adr/ADR-016-idempotent-mutations.md

#### §1 Edits

> A repeated edit is handled by ADR-012. If the first attempt was applied, the repeat is
> `409 stale_write`; the client re-reads the resource and sees the change. Nothing is applied twice.

#### §5 Deletes

> A repeated delete finds nothing and answers `404 <resource>_not_found`. The web treats a `404`
> on a delete as "already deleted": it closes the dialog and refreshes the list. _(detail)_

## Existing code

| What                                                 | Where                                                                                           | Use                                                                                                                                                                                                                             |
| ---------------------------------------------------- | ----------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GoalReferences.lockForExisting` / private `lock`    | `apps/api/src/modules/goals/application/goal-references.ts`                                     | `lock(ref, refuseCompleted, tx)`: Project archived → Goal archived → Completed (only when `refuseCompleted`) → date check; `lockForExisting` passes `false`. The one switch; its JSDoc ("a Completed Goal is accepted") changes |
| `GoalReferences.summariesOf`, `GoalSummary`          | same file; `goals/contracts/index.ts` exports the type                                          | `{ id, name, archived, project }`; the only caller is `contributions` `ListContributions`                                                                                                                                       |
| `GoalRepository.summariesOf` (port + Prisma raw SQL) | `goals/application/goal-repository.ts:182`, `goals/infrastructure/prisma-goal-repository.ts:93` | selects `id, name, archived_at IS NOT NULL, project_id`; no `status` yet                                                                                                                                                        |
| `GoalCompletedError`                                 | `goals/domain/errors.ts`, exported by `goals/contracts`                                         | reuse                                                                                                                                                                                                                           |
| `ContributionGate.run`                               | `contributions/application/contribution-gate.ts`                                                | future date → `weekOf` + `assertOpen` → `lockForNew`/`lockForExisting` → write; propagates goal errors unchanged                                                                                                                |
| `UpdateContribution`, `DeleteContribution`           | `contributions/application/update-contribution.ts`, `delete-contribution.ts`                    | load + `assertWorkspaceResource` first, then the gate with `goalState: 'existing'`; JSDoc of Delete says "the Goal's state never blocks beyond archiving (D-04-31)" — changes                                                   |
| `toApiError`                                         | `contributions/presentation/contributions.controller.ts:298`                                    | already maps `GoalCompletedError` → `409 goal_completed` for every endpoint; the `@ApiConflictResponse` descriptions of `update` and `remove` lack `goal_completed`                                                             |
| `ListContributions`, `ContributionListItem`          | `contributions/application/list-contributions.ts`                                               | builds `goal: { id, name, archived }` from `summariesOf`, `weekFinalized` from `weeks`                                                                                                                                          |
| `ContributionGoalDto`, `ContributionPageResponseDto` | `contributions/presentation/contribution-page.response.dto.ts`                                  | AC-5 field goes on `ContributionGoalDto`                                                                                                                                                                                        |
| Generated client                                     | `packages/api-client` (`pnpm --filter @archipelago/api-client generate`, `openapi-ts`)          | regenerate, never hand-edit; `apps/web/src/lib/api/list-contributions.ts` maps fields explicitly, so a new field does not break web typecheck                                                                                   |
| `goal-references-fakes.ts`                           | `apps/api/test/support/`                                                                        | fake of `GoalReferences` for unit tests                                                                                                                                                                                         |

**Existing tests this story makes wrong** (they encode BR-014 D24; TEST_FIRST lists each as changed
by D-05-16, never as a silent edit):

| Test                                                                                                                                                                         | Now expects                   | After D-05-16                                                                                                                 |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `test/contributions-update.e2e-spec.ts:160` "is not blocked by a Completed Goal"                                                                                             | 200                           | `409 goal_completed`, row unchanged                                                                                           |
| `test/contributions-delete.e2e-spec.ts:113` "is not blocked by a Completed Goal"                                                                                             | 204                           | `409 goal_completed`, row stays                                                                                               |
| `test/contributions-lifecycle.e2e-spec.ts:203` scenario 4 (BR-014 D24)                                                                                                       | edit then delete succeed      | refused; or rewritten via Reopen                                                                                              |
| `test/goals-progress-independence.e2e-spec.ts:254` "edit then delete on a Completed Goal at 100%"                                                                            | succeed                       | its intent is §2.1 rule 9 (independence): needs a new setup (Active Goal at 100%, or Reopen first), not a flipped expectation |
| `contributions/application/delete-contribution.int-spec.ts:99` "deletes the row of a Completed Goal"                                                                         | deleted                       | refused                                                                                                                       |
| `goals/application/goal-references.spec.ts:277` "accepts a Completed, non-archived Goal" (and, in the same `lockForExisting` block, the Completed cases at :348, :359, :376) | accepted / date-check outcome | `GoalCompletedError` first                                                                                                    |
| `goals/application/goal-references.int-spec.ts:356`, `:368`, `:379`, `:392` (the `describe('lockForExisting')` block at :355)                                                | accepted / date outcome       | `GoalCompletedError`                                                                                                          |
| `goals/application/goal-references.race.int-spec.ts:232` "(b) Complete Goal first: an existing Contribution is still accepted"                                               | accepted                      | inverted by AC-3: the committed Complete is seen under the lock → `GoalCompletedError`                                        |

`contributions/application/contribution-gate.spec.ts:153` only checks propagation: unaffected.
The `it.each` at `goal-references.spec.ts:286` (archived cases of `lockForExisting`) stays: archived
wins over Completed.

**Existing tests AC-5 touches** (exact shape of the Goal summary or row; add `completed`, no other
expectation changes):

| Test                                                                                                                                          | Shape pinned                                                                                                        |
| --------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `test/openapi.e2e-spec.ts:884`                                                                                                                | one loop requires exactly `archived, id, name` on both `ContributionGoalDto` and `ContributionProjectDto`: split it |
| `test/openapi.e2e-spec.ts:926`, `:961`                                                                                                        | 409 codes of `updateContribution` / `deleteContribution`; `goal_completed` joins them                               |
| `test/contributions-list.e2e-spec.ts:247` (`goal: {…, archived: false}`), `:300` (Completed Goal row, `toMatchObject`)                        | exact row; `:300` is where a Completed row can assert `completed: true`                                             |
| `contributions/application/list-contributions.spec.ts:391`, `:401`                                                                            | exact `goal` objects                                                                                                |
| `goals/infrastructure/prisma-goal-repository.references.int-spec.ts:322` ("summariesOf answers name, archived flag and projectId")            | exact repository rows                                                                                               |
| `goals/application/goal-references.spec.ts:501` (`GoalReferences.summariesOf` block) and `test/support/goal-references-fakes.ts` (`goalRows`) | composed summaries; fake row type                                                                                   |

## Answered by the repository

| #   | Question                                           | Answer                                                                                                                                               | Source                                   |
| --- | -------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------- |
| R1  | Which code refuses?                                | `409 goal_completed`: the code Create answers; `toApiError` already maps it for every Contribution endpoint                                          | D-04-20, controller `toApiError`         |
| R2  | Does it apply to every edit, even Note-only?       | Yes: "neither edited nor deleted"                                                                                                                    | D-05-16                                  |
| R3  | Where is the race seen?                            | `lock` reads the Goal `FOR SHARE` after `lockOfChild`; Complete/Reopen write the Goal row, so a committed Complete is seen, an uncommitted one waits | `goal-references.ts`, module map `goals` |
| R4  | Does Create change?                                | No: `lockForNew` keeps its refusal; a repeated create still answers `200` before any refusal                                                         | CON-AC-15, D-04-24                       |
| R5  | Completed vs stale `version` on Edit?              | The blocking state wins; `stale_write` stays last                                                                                                    | D-04-30, ADR-012                         |
| R6  | Repeated Delete of a gone row of a Completed Goal? | `404 contribution_not_found` (load-check precedes the gate)                                                                                          | D-04-31, ADR-016 §5                      |
| R7  | Does a refused write bump the Workspace revision?  | No: the refusal writes nothing; a successful Edit/Delete bumps it via the US-05-13-api triggers as before                                            | D-05-20, module map `workspaces`         |
| R8  | Shared validation vectors?                         | None: a lifecycle refusal is not a validation rule                                                                                                   | story Notes, ADR-004                     |
| R9  | Authorization                                      | Unchanged: Contribution loaded and checked first (`404`/`403`), Workspace from the principal                                                         | ADR-011, D-04-30, D-04-31                |

## Questions for the human

### Q1 [errors] — blocking

- **Question:** Where does `409 goal_completed` sit in the Edit and Delete refusal orders?
- **Why it matters:** AC-3 needs one answer when a Completed Goal is also archived, its Project is
  archived, or its week is finalized; tests pin the order.
- **Recommended:** The D-04-20 slot, as Create: Edit `… week_finalized → project_archived →
goal_archived → goal_completed → goal_not_active_on_date → stale_write`; Delete `… week_finalized
→ project_archived → goal_archived → goal_completed → conditional delete`. No new code path:
  `lockForExisting` refuses Completed exactly like `lockForNew`.

### Q2 [response]

- **Question:** Shape of the AC-5 field on `ContributionGoalDto`: `completed: boolean` or
  `status: 'active' | 'completed'` (as `GoalResponseDto.status`)?
- **Why it matters:** the web stories (US-05-17/18/19-web) read it; the DTO, OpenAPI and the
  regenerated client fix it.
- **Recommended:** `completed: boolean`, required, next to `archived` (AC-5: "next to the archived
  flags"); `GoalSummary` gets the same field, read in the same query.

### Q3 [scope]

- **Question:** The BRD and EPIC-04 still say "allowed" (see Drift). Confirm the amendment is
  promoted at this story's HUMAN_ACCEPTANCE (D-05-16), and that it also covers the D24 wording in
  `docs/stories/epic-04/decisions.md` D-04-20 and D-04-31 and the module map `goals` line
  ("Completed (new only)").
- **Why it matters:** until then every later CONTEXT of the epic meets the same conflict, and the
  Promote list of REVIEW needs the full set.
- **Recommended:** Yes, all at HUMAN_ACCEPTANCE; the module map line is updated there too.

## Needs an ADR

None.

## Drift

- **BRD BR-014 (cont., D24)** and **BRD §8.6 D24** ("Edit and delete stay allowed") vs **D-05-16**
  (owner, 2026-12-14): D-05-16 wins by the owner's explicit decision; the BRD edit is owned by this
  story's HUMAN_ACCEPTANCE. The D24 line is not quoted above. **FR-024** and **FR-025** are amended
  with it (FR-025 names only finalized weeks and archived Goal/Project).
- **EPIC-04 Q-04-2** ("Allowed"), **§13 item 6** ("resolved: none (D24)"), §3 Edit/Delete and
  CON-AC-26 (archived only): superseded by D-05-16, amended at the same acceptance.
- **`docs/stories/epic-04/decisions.md` D-04-20** "(creating only, BR-014 D24)" and **D-04-31** "a
  Completed Goal does not block, BR-014 D24": superseded for Edit and Delete; not named by
  D-05-16 — see Q3.
- **Module map** `goals` line "Completed (new only)": changes at acceptance.
- `docs/epics/EPIC-04` §3 Edit already asks for "current Goal/Project status" alongside Create's
  rules, which is consistent with D-05-16.
