---
artifact_type: context
story: US-04-03-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-08T20:37:41Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-04/US-04-03-api/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: apps/api/AGENTS.md, commit: 6713c3d23d6b }
  - { path: apps/api/docs/api-patterns.md, commit: 3d8739774d61 }
  - { path: apps/api/docs/patterns/01-unit-of-work.md, commit: 3d8739774d61 }
  - { path: apps/api/docs/patterns/03-tests.md, commit: 55684421d422 }
  - { path: apps/api/docs/patterns/06-persistence-logging.md, commit: b6de1b9b17ff }
  - { path: apps/api/docs/patterns/08-authentication.md, commit: 8ec7c99ebc6d }
  - { path: docs/architecture/module-map.md, commit: ab1c17ce6a51 }
---

# US-04-03-api — Context

## Story in one line

The first published contract of `goals` (`goals/contracts/` is empty today): inside the caller's
transaction it resolves a Goal of the caller's Workspace (`404` / `403`, ADR-011), locks the Goal
and its Project for sharing, and answers whether the Goal can take a **new** Contribution or an
**existing** one being edited/deleted on a local date — current state (Project archived, Goal
archived, Goal Completed for create only) plus, for dates on/after creation, "Active and not
archived during part of that day" from the Goal's own lifecycle history (`goal_transitions`), with
the pre-creation waiver. No HTTP endpoint; Create (US-04-04-api), Edit (US-04-07-api) and Delete
(US-04-08-api) only call it. Week finalization, future dates and field validation are the callers'.

## Sources

### docs/product/archipelago-business-requirements.md

#### BR-009

> - **Rule:** Active ⇄ Archived; no Delete. Archived Project is read-only; blocks new Goals, new/edited/deleted Contributions and Progress updates for its Goals; does not change Goal status/flags or Weekly Focus; restore is immediate and does not restore archived Goals.

#### BR-010

> - **Rule:** Status (Active/Completed) and Archived are independent. **Mark as Completed** only for an Active, non-archived Goal at 100% with confirmation; reaching 100% never completes automatically. Completed locks progress and blocks new Contributions until **Reopen**, which keeps progress and creates no Progress Event. Completed Goals may still have metadata edited.

#### BR-011

> - **Rule:** A Goal under an archived Project cannot be edited, completed, reopened, restored, progressed or receive Contributions. If both are archived: Restore Project, then Restore Goal.

#### BR-014

> - **Rule:** Current Goal Active (not Completed, not Archived) and current Project Active; target week unfinalized; for dates on/after Goal creation the Goal must have been Active and not archived during part of that date; for dates before Goal creation the historical check is waived (approved exception).

#### BR-014 (D23)

> - **Rule (cont., D23):** The historical check reads only the Goal's own state. The Project must be Active now; periods in which the Project was archived in the past are not checked and no Project archive history is kept for this rule.

#### BR-014 (D24)

> - **Rule (cont., D24):** "Current Goal Active" applies to creating a Contribution. An existing Contribution of a Completed, non-archived Goal in an unfinalized week can still be edited and deleted; an Archived Goal or Project blocks both (BR-011).

#### BR-018

> - **Rule:** Week = [Monday 00:00, next Monday 00:00) in the week's snapshotted IANA timezone; profile timezone change applies from the next calendar week and never re-buckets history. Week ID = local Monday date.

#### FR-022 (errors)

> - Given a finalized week, a future date, or a historically inactive Goal, then specific errors appear ("Week finalized", "Future dates are not allowed", "Goal was not active on this date").

#### NFR-002

> - **Requirement:** Every read and write is authorized server-side against the user's Workspace; guessing IDs grants nothing; UI visibility is not authorization.

#### NFR-003

> - **Requirement:** Name uniqueness, progress updates, plan versions, reflection drafts and finalization are safe under concurrent requests; stale writes are rejected, never silently overwritten; finalized history cannot be modified by a race.

### docs/epics/EPIC-04_Contributions_Management.md

#### §3 Create

> - The current parent Project must be **Active** (not Archived).
> - The current Goal must be **Active** (not Completed or Archived).
> - A currently Completed Goal must first be **Reopened**, even when it was Active on the selected historical date.
> - For a Contribution date **on or after Goal creation**, the Goal must have been **Active and not Archived** during at least part of the selected date.
> - **Approved pre-creation backfill exception:** A Contribution date **before Goal creation** is permitted without requiring the Goal to have existed or been Active on that historical date. The current Goal and Project must both be Active, the target week must be unfinalized, the date must not be in the future, and all normal field/duration validation applies. Never reject solely because `date < goal.createdAt`.

#### §3 Edit — archived blocks

> - Current Archived Goal or Archived Project blocks editing until the appropriate Restore action.

#### §3 Edit — revalidate on Save

> - Date eligibility must be revalidated on Save using the same pre-creation exception and post-creation historical rules as Create, alongside current Goal/Project status.

#### §3 Delete

> - Block if its current Goal or Project is Archived; Restore first.

#### §3 Restoring archived entities

> - If both are Archived: Restore Project, then Restore Goal.

#### §3 server-side

> All mutations are authorized and validated server-side; disabled UI actions are not sufficient enforcement.

#### §4 item 8

> 8. For dates on/after Goal creation, historical Goal lifecycle eligibility applies alongside current-state restrictions. For dates before Goal creation, waive only the historical Active-on-date requirement; current Goal/Project Active status and all other checks remain mandatory.

#### §4 reason

> - `Goal was not active on this date`

#### §4 other failures

> Other failures should give actionable messages without exposing internal details.

#### CON-AC-13

> - **CON-AC-13:** A Contribution dated before Goal creation is allowed when the current Goal and Project are Active, the target week is unfinalized, the date is not future, and normal validation passes; historical Active-on-date is explicitly waived for this case.

#### CON-AC-14

> - **CON-AC-14:** For dates on/after Goal creation, Goal must have been Active and not Archived during some part of the selected date; for pre-creation dates, CON-AC-13 takes precedence.

#### CON-AC-15

> - **CON-AC-15:** Currently Completed Goal must be Reopened before new historical or current Contributions.

#### CON-AC-16

> - **CON-AC-16:** Currently Archived Goal or Project blocks creation.

#### CON-AC-26

> - **CON-AC-26:** Current Archived Goal or Project blocks Edit and Delete until restored.

#### CON-AC-27

> - **CON-AC-27:** If both Project and Goal are Archived, Project must be restored first.

#### CON-AC-40

> - **CON-AC-40:** Backend validates Workspace access, lifecycle restrictions, dates, duration, and week finalization independently of UI.

#### §11 Goal lifecycle history

> - **Goal lifecycle history** comes from the Goals module contract (EPIC-03 §7); this module does not read Goal tables. Only the Goal's own state is checked historically; the Project must be Active now and no Project archive history is needed (BR-014, D23).

#### §11 races

> - Ensure finalization checks and mutations are serialized or otherwise protected from races.

#### Q-04-1

> **Yes.** The historical check reads only the Goal's own state; the Project must be Active now (BRD BR-014, D23).

#### Q-04-2

> **Allowed.** An existing Contribution of a Completed, non-archived Goal in an unfinalized week can be edited and deleted; only creating needs Reopen (BRD BR-014, D24).

### docs/epics/EPIC-03_Goals_Management.md

#### §7 Goal lifecycle history

> - **Goal lifecycle history (contract for EPIC-04):** Contribution eligibility needs to know whether a Goal was Active and not Archived during part of a past date (BRD BR-014, EPIC-04 §3). The Goals module therefore keeps the time of every Complete, Reopen, Archive and Restore transition and answers that question through its `contracts/`; other modules never read Goal tables. Recording starts with the first transition story of this epic, so no history is missing when EPIC-04 arrives. The storage design is an engineering choice.

### docs/epics/EPIC-02_Projects_Management.md

#### §13 item 7

> 7. Specific handling of archive operations racing with in-flight Contribution/Progress requests.

### docs/stories/epic-03/decisions.md

#### D-03-05 (Contributions)

> - Contributions blocked for a Completed or Archived Goal and for a Goal of an Archived Project (GOAL-AC-25, 29, BR-014) → EPIC-04; the Goal lifecycle history starts recording with US-03-07-api (Archive, Restore) and US-03-08-api (Complete, Reopen); the contract method that answers "was the Goal Active and not archived during part of this date" is added by the EPIC-04 story that needs it (epic §7).

### docs/stories/epic-02/decisions.md

#### D-02-02 (race)

> Epic §13.7 (archive racing an in-flight Contribution/Progress request) is settled in the EPIC-04 and EPIC-05 specifications.

### docs/stories/epic-04/decisions.md

#### D-04-08 (eligibility contract)

> The `goals` contract method that answers "can this Goal take a Contribution on this date" (current state, Project Active, Active and not archived during part of the date, the pre-creation exception) is its own story (US-04-03-api, D-03-05), so Create stays one module plus contract calls.

#### D-04-12 item 3

> 3. **One internal function** of `contributions`, added by Create: lock the weeks (one or more, ascending, ADR-014), check the Goal through the eligibility contract (US-04-03-api), run the caller's write, in one transaction. Edit and Delete reuse it.

#### D-04-17

> - **Decision:** When no timezone-history entry has `effective_from_week` ≤ the week's Monday (a date before the registration or backfilled first week), the week takes the timezone of the Workspace's earliest entry. "The week of a local date" therefore always answers for a Workspace with at least one entry; a Workspace with no entry remains an invariant breach (`500`, as `today`). Whether Create accepts a date before registration is not decided here (US-04-04-api).

### docs/adr/ADR-011-workspace-scoping.md

#### Decision — single resource by ID

> - **A single resource by ID** is loaded by ID, then checked:
>   1. no row → `404 <resource>_not_found`;
>   2. a row of another Workspace → `403 forbidden`, with no detail about the resource;
>   3. otherwise the use case continues.
>      The check is one shared application helper used by every module's use cases, so the order and
>      the codes cannot differ between modules. A write uses the same load-then-check inside its
>      transaction before it changes anything.

#### Decision — references in a request

> - **References in a request** (a `projectId` when creating a Goal, a `goalId` when adding a
>   Contribution) are resolved through the owning module's contract with the caller's `workspaceId`
>   and follow the same `404` / `403` rule.

#### Decision — tests

> - **Tests.** Every module has an integration or e2e test that reads and mutates each of its
>   resources as a user of another Workspace and expects `403`, and lists them and expects an empty
>   result.

### docs/adr/ADR-008-api-error-format.md

#### Decision — mapping

> - **Mapping:** one global exception filter in `src/common/` renders `ApiError`. Domain errors are
>   plain classes carrying a `code`; the presentation layer maps them to a status. Unknown errors
>   become `500 internal_error` and are logged per ADR-007 with the error, never the request body.

#### Decision — status

> - **Status → typical code:** `400 validation_failed` (with `fieldErrors`), `401` for
>   authentication failures (`invalid_credentials`, `session_invalid`), `403 forbidden`,
>   `404 <resource>_not_found`, `409` for conflicts (`email_already_registered`), `422` for a
>   business rule refusing a valid request, `429 rate_limited`, `500 internal_error`.

### docs/adr/ADR-014-weeks-module.md

#### Decision — contract (intro)

> Other modules use only these operations, inside their own transaction:

#### Decision — contract (week of a local date)

> | the week of a local date | Contribution date → week; `?week=YYYY-MM-DD` validation (must be a Monday) |

#### Decision — contract (week boundaries)

> | the boundaries of a week as instants | Queries over `timestamptz` columns (history, Start/End progress) |

#### Decision — timezone of a week

> - The timezone of week `W` is the entry with the greatest `effective_from_week` ≤ `W`. This is
>   D22 without a scheduled job: a week that has started can no longer be affected by a change, a
>   future week follows the latest change made before it starts, and a week with no record of any
>   kind still has a defined timezone.

#### Decision — lock order

> - Lock order, to avoid deadlocks: week rows first, in ascending `week_start`, then the module's
>   own rows. This extends api-patterns §1.

### docs/adr/ADR-017-date-library.md

#### Decision — other modules

> - **Other modules** do no timezone arithmetic. They ask the `weeks` contract (ADR-014). Adding
>   or subtracting a fixed duration from an instant in UTC (a token expiry, a cooldown) is not
>   timezone arithmetic and stays plain `Date` code.

#### Decision — boundary

> - **Boundary.** Only `modules/weeks/domain/` imports it. It is plain TypeScript with no
>   framework, so the domain rule of AGENTS.md §3.8 holds. No `Temporal` type appears in the
>   module's `contracts/`, in a DTO, in Prisma code or in another module: across the boundary a
>   calendar date is a `YYYY-MM-DD` string, an instant is a `Date`, a timezone is an IANA name
>   (ADR-006).

#### Decision — daylight saving

> - **Daylight saving.** _(detail)_ A week starts at the first instant of its Monday in the week's
>   timezone — `PlainDate.toZonedDateTime(timeZone)`, which is the start of the day even where
>   00:00 does not exist on that date. A week is therefore not always 168 hours long; nothing may
>   assume it is. Where a wall-clock time must be resolved, the default `compatible` rule is used.

### docs/adr/ADR-006-date-time-handling.md

#### Decision — database now

> - **Database "now"**: a column default `now()` is allowed for audit timestamps (`created_at`,
>   `updated_at`); rule decisions (expiry, eligibility) use the `Clock`.

#### Decision — calendar dates

> - **Calendar dates** (a day, e.g. a week's local Monday): PostgreSQL `date`, a `YYYY-MM-DD` string
>   in code and on the wire, never a `Date`. When the day depends on a timezone, the IANA timezone
>   name (e.g. `Europe/Kyiv`) is stored next to it.

## Existing code

| What                                                                                                                                                                                                           | Where                                                                              | Use                                                                                                                    |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `goals/contracts/`                                                                                                                                                                                             | only `.gitkeep`; `GoalsModule` has no `exports`                                    | first goals contract: add `contracts/index.ts`, export the provider from `GoalsModule`                                 |
| `GoalRepository.findById` (unlocked, by ID only, no Workspace filter)                                                                                                                                          | `goals/application/goal-repository.ts`, `infrastructure/prisma-goal-repository.ts` | load-then-check; no locking read of a Goal exists yet — a `FOR SHARE` read is new                                      |
| `GoalView` (`status`, `archived`, `createdAt`, `projectId`)                                                                                                                                                    | `goal-repository.ts`                                                               | current state for AC-1 / AC-4                                                                                          |
| `goal_transitions` (`kind` ∈ `completed`/`reopened`/`archived`/`restored`, `occurred_at` from `Clock`, index `(goal_id, occurred_at)`), written in the same statement pair as each transition                  | `prisma/schema.prisma` `GoalTransition`; `PrismaGoalRepository.transition`         | the lifecycle history AC-2 replays; no read of it exists yet                                                           |
| `goals.created_at` = DB `now()` default; transitions use `Clock`                                                                                                                                               | `schema.prisma` `Goal`; `create-goal.ts`                                           | see Q2                                                                                                                 |
| `ProjectReferences.lockOfChild({ projectId, caller }, tx)` → `{ archived }`, `FOR SHARE`, missing = `500`, foreign = `403`                                                                                     | `projects/contracts`                                                               | Project lock and current state (AC-1, AC-5)                                                                            |
| `assertWorkspaceResource`, `WorkspaceResourceNotFoundError`, `WorkspaceAccessDeniedError`; `WorkspaceResourceType` already has `'goal'`                                                                        | `workspaces/contracts`                                                             | AC-5 `404 goal_not_found` / `403 forbidden` (mapped by the caller's `presentation/`)                                   |
| `CallerWorkspace.of`                                                                                                                                                                                           | `workspaces/contracts`                                                             | the caller resolves `workspaceId`; the contract takes `caller: { userId, workspaceId }` like `lockOfChild`             |
| `WeekCalendar.weekOf(workspaceId, date, tx)` → `{ weekStart, timeZone }` (D-04-17 fallback); `today`; `startHistory` — no day or week boundaries                                                               | `weeks/contracts`, `weeks/domain/week.ts`                                          | timezone of the date's week; boundaries missing → Q1                                                                   |
| `WeekLock.assertOpen`                                                                                                                                                                                          | `weeks/contracts`                                                                  | caller's (D-04-12 item 3), not this story                                                                              |
| Existing refusal codes `409 project_archived`, `409 goal_archived`, `404 goal_not_found`; errors `GoalArchivedError`, `GoalProjectArchivedError`                                                               | `goals/presentation/goals.controller.ts`, `goals/domain/errors.ts`                 | candidates for the reasons; final codes are SPECIFICATION's (story Notes)                                              |
| `goals` already depends on `projects`, `weeks`, `workspaces`; `contributions` module is empty folders                                                                                                          | `goals.module.ts`; `modules/contributions/`                                        | no new dependency direction (module map: `contributions` → `goals`)                                                    |
| Fixtures: `insertGoal` (status/archived, **no `created_at`, no transitions**), `goalTransitionsOf`, `createUserWithWorkspace` (UTC from 2000-01-03, `withTimeZone: false`), `FakeClock`, `goal-status-race.ts` | `apps/api/test/support/`                                                           | AC-2/AC-3 tests need a fixture that sets `created_at` and inserts transitions; race tests follow `goal-status-race.ts` |

## Answered by the repository

| #   | Question                                                | Answer                                                                                                                                                                                                                                                                                                                                                                                                   | Source                                                               |
| --- | ------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| R1  | Is there lifecycle history for every Goal?              | Yes: `goal_transitions` was created with the first transition story; every Archive/Restore/Complete/Reopen writes a row; a Goal starts Active and not archived at `created_at`                                                                                                                                                                                                                           | EPIC-03 §7, D-03-05, migration `20261203210000_add_goal_transitions` |
| R2  | Is a Project archive period read historically?          | No — only the Goal's history; the Project's current state only                                                                                                                                                                                                                                                                                                                                           | BR-014 D23, Q-04-1, §11                                              |
| R3  | Does Completed block edit/delete?                       | No; only create. Archived Goal or Project blocks all three                                                                                                                                                                                                                                                                                                                                               | BR-014 D24, Q-04-2, CON-AC-26                                        |
| R4  | Reason when Goal and Project are both archived?         | The Project reason (Restore Project first)                                                                                                                                                                                                                                                                                                                                                               | BR-011, CON-AC-27, story AC-1                                        |
| R5  | Reason for a Goal both Completed and archived (create)? | The archived reason: Reopen requires a non-archived Goal (reopen guard `status = 'completed' AND archived_at IS NULL`), so Restore comes first                                                                                                                                                                                                                                                           | `PrismaGoalRepository.transition`; BR-011                            |
| R6  | Who checks week finalized, future date, duration, note? | The caller (Create/Edit/Delete), in the same transaction, weeks locked first                                                                                                                                                                                                                                                                                                                             | D-04-12 item 3, ADR-014 lock order, story Notes                      |
| R7  | Lock order inside the contract?                         | Read the Goal unlocked for its `projectId` (immutable), `lockOfChild` the Project `FOR SHARE`, then the Goal `FOR SHARE`, then read its history in a later statement (under READ COMMITTED it sees a transition committed while waiting). Matches Goal Archive/Restore/Complete/Reopen (Project share, then Goal write), so no deadlock; `FOR SHARE` (not `FOR KEY SHARE`) conflicts with their `UPDATE` | pattern 01, pattern 08, `archive-goal.ts`                            |
| R8  | Foreign / unknown Goal?                                 | `403 forbidden` / `404 goal_not_found` via `assertWorkspaceResource` with `resourceType: 'goal'`                                                                                                                                                                                                                                                                                                         | ADR-011, pattern 08                                                  |
| R9  | Is there an HTTP endpoint?                              | No; contract only. Reason codes and statuses are fixed in the spec and mapped by each caller                                                                                                                                                                                                                                                                                                             | story Notes, ADR-008 Mapping                                         |
| R10 | Interval semantics of "during part of that day"?        | Half-open `[day start, next day start)` in the date's week timezone (as BR-018 weeks); a transition at exactly the next day's start belongs to the next day                                                                                                                                                                                                                                              | BR-018, ADR-017 DST bullet                                           |

## Questions for the human

### Q1 [dependencies] — blocking

- **Question:** AC-2 needs the start and end instants of a local date in its week's timezone. The `weeks` contract has no such operation (only `today`, `weekOf`, `startHistory`; even ADR-014's "boundaries of a week as instants" is not delivered), and ADR-017 forbids timezone arithmetic outside `weeks`. May this story add one operation to `weeks` — "the boundaries of a local date as instants" (`{ start, end }`, `Date`s, start of day per ADR-017 DST rule, timezone from `weekOf` incl. the D-04-17 fallback)?
- **Why it matters:** the story then changes two modules (`weeks` contract + domain, `goals`); without it the historical check cannot be built inside the rules. ADR-014's contract table lists operations "other modules use only".
- **Recommended:** Yes, in this story (same layer, `weeks` owns the arithmetic, `goals` → `weeks` already exists). It is a refinement of ADR-014's "boundaries" row, not a new ownership; record it at acceptance in the module map's `weeks` line (no ADR amendment) — or, if the owner prefers, add a line to ADR-014's contract table.

### Q2 [rules] — non-blocking

- **Question:** "Before Goal creation" compares a local date with the instant `goals.created_at` (a DB `now()` default, while transitions use `Clock`). Which test decides it?
- **Why it matters:** the creation day in another timezone than the date's week would need a second lookup; DB vs `Clock` time can differ by milliseconds.
- **Recommended:** compare instants only: the date is pre-creation when its day **end** ≤ `created_at` (AC-3, waiver); otherwise the history is replayed from `created_at` (Active, not archived) — so the creation day itself is checked historically and is eligible unless the Goal was never Active and non-archived in `[max(day start, created_at), day end)`. `created_at` stays an audit default (ADR-006); tests set it explicitly.

### Q3 [errors] — non-blocking

- **Question:** Precedence and codes of the reasons.
- **Why it matters:** CON-AC-27 fixes only Project before Goal; Create and Edit map them to statuses.
- **Recommended:** Project archived → Goal archived → Goal Completed (create only) → not active on this date (current checks before history, epic §4 item 8). Reuse `409 project_archived` and `409 goal_archived`; new `409 goal_completed` and `422 goal_not_active_on_date` (ADR-008: a business rule refusing a valid request). The contract throws domain errors with a `code`; callers map them.

### Q4 [concurrency] — non-blocking

- **Question:** Is AC-5 proven by an integration race test per pair (Archive Project, Archive Goal, Complete Goal vs the check holding its locks)?
- **Why it matters:** sets the test matrix; AC-5 says "waits or is seen".
- **Recommended:** Yes: one `*.int-spec.ts` with a held transaction for each of the three, following `goal-status-race.ts`; the check run after the competing commit sees the new state.

### Q5 [response] — non-blocking

- **Question:** What does the contract return on acceptance?
- **Why it matters:** Create's response shows the Goal and its Project (US-04-04-api); a second read would repeat the lock and checks.
- **Recommended:** a small read model `{ goalId, projectId }` (plus names only if US-04-04-api's spec needs them — decided there); one method with a mode `create | change` (or two methods mirroring `lockForNewChild` / `lockOfChild`) is SPECIFICATION's.

## Needs an ADR

None (Q1 is a contract operation inside ADR-014's ownership).

## Drift

None. PRD §6.3 matches BR-014.
